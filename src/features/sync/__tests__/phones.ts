// src/features/sync/__tests__/phones.ts
// Test helper: phones with the real app code and a server with the project's real SQL. Only the clocks and the connection are played.
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';

import { createAccountServer } from '@/features/account/account-server';
import { createOwners } from '@/features/account/owners';
import type { Profile, Role } from '@/features/account/types';
import { type CardStore, createCardStore } from '@/features/card/card-store';
import { createClosedNotices } from '@/features/people/closed-notices';
import { createOthers } from '@/features/people/others';
import { connect } from '@/lib/connect';
import { addDays, fromDay, sadhanaDay } from '@/lib/dates';
import { openNodeDb } from '@/lib/db/__tests__/node-db';
import { prepareDatabase } from '@/lib/db/migrations';

import { createSync } from '../sync';
import { createSyncServer } from '../sync-server';
import { createSyncStore } from '../sync-store';

const { Worker } = process.getBuiltinModule('node:worker_threads');

type Waiting = { resolve: (answer: never) => void; reject: (error: Error) => void };

function startServer() {
  const worker = new Worker(join(__dirname, '../../../../dev/stand-in-worker.mjs'));
  const waiting = new Map<number, Waiting>();
  let last = 0;
  worker.on('message', ({ number, answer, error }: { number: number; answer: never; error?: string }) => {
    const { resolve, reject } = waiting.get(number)!;
    waiting.delete(number);
    if (error) reject(new Error(error));
    else resolve(answer);
  });
  worker.on('error', (error: Error) => waiting.forEach(({ reject }) => reject(error)));

  function ask<Answer>(kind: string, question: object): Promise<Answer> {
    const number = ++last;
    return new Promise<Answer>((resolve, reject) => {
      waiting.set(number, { resolve: resolve as Waiting['resolve'], reject });
      worker.postMessage({ number, kind, ...question });
    });
  }

  return {
    ask,
    sql: <Row>(text: string, values: unknown[] = []) => ask<Row[]>('sql', { text, values }),
    stop: () => worker.terminate(),
  };
}

export type StandInServer = ReturnType<typeof startServer>;

// One server for all tests of a file. Its database takes a few seconds to start, more when several files begin at once, so that time does not count for the first test.
export function testServer(): StandInServer {
  const server = startServer();
  beforeAll(() => server.sql('select 1'), 60_000);
  afterAll(() => server.stop());
  return server;
}

export type Person = { id: string; session: string };

// The server uses the real date, so the stories happen in the days before it.
export const day = (ago: number) => addDays(sadhanaDay(new Date()), -ago);

export const NAME = { name: 'Ananda', templeOrCity: null, role: 'devotee' as const };

type Who = { name?: string; role?: Role; isVisible?: boolean };

export async function newPerson(server: StandInServer, goal = 16, since = day(20), { name = 'Ananda', role = 'devotee', isVisible = true }: Who = {}): Promise<Person> {
  const id = randomUUID();
  const session = JSON.stringify(await server.ask('person', { id }));
  await server.sql(`insert into public.profiles (id, display_name, role, is_visible, time_zone) values ($1, $2, $3, $4, 'Asia/Kolkata')`, [id, name, role, isVisible]);
  await server.sql('insert into public.friend_visibility (owner_id) values ($1)', [id]);
  await server.sql('insert into public.mala_goals (owner_id, starts_on, goal) values ($1, $2, $3)', [id, since, goal]);
  return { id, session };
}

type Request = { path: string; body: Record<string, unknown> };

export function createPhone(server: StandInServer, today = day(5)) {
  const clock = { now: fromDay(today), timeZone: 'Asia/Kolkata' };
  // before and after can hold a request up, change something in the meantime, or lose the answer by throwing.
  const net = { online: true, status: 0, requests: [] as string[], before: async (_: Request) => {}, after: async (_: Request) => {} };
  const db = openNodeDb();
  prepareDatabase(db);
  const kept = new Map<string, string>();
  const storage = {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: async (key: string, value: string) => void kept.set(key, value),
    removeItem: async (key: string) => void kept.delete(key),
  };

  const fetch = (async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const { pathname: path, search: query } = new URL(String(input));
    const body = init.body ? JSON.parse(String(init.body)) : {};
    net.requests.push(path.split('/').at(-1)!);
    if (!net.online) throw new TypeError('Network request failed');
    if (net.status) return new Response('{"message":"down"}', { status: net.status });
    await net.before({ path, body });
    const token = new Headers(init.headers).get('authorization')?.replace('Bearer ', '') ?? null;
    const answer = await server.ask<{ status: number; body?: unknown; range?: string }>('request', { method: init.method ?? 'GET', path, query, body, token });
    await net.after({ path, body });
    if (!net.online) throw new TypeError('Network request failed');
    return new Response(answer.body === undefined ? null : JSON.stringify(answer.body), { status: answer.status, headers: { 'content-type': 'application/json', 'content-range': answer.range ?? '' } });
  }) as typeof globalThis.fetch;

  const connection = connect({ url: 'https://sadhana.example.com', key: 'publishable', storage, fetch });
  void connection.client.auth.stopAutoRefresh();
  const owners = createOwners(db, () => clock.now);
  const account = createAccountServer(connection);
  const sync = createSync(createSyncServer(connection.client), () => clock.timeZone);

  // What the server said last about the own profile, by account.
  const profiles = new Map<string, Profile>();
  // Accounts without a profile on the server.
  const missing: string[] = [];
  const others = createOthers(connection.client, { closedNotices: (person) => createClosedNotices(db, person), onProfile: (person, profile) => void profiles.set(person, profile), onMissing: (person) => void missing.push(person), pause: 0 });

  function openCards(person: Person, owner: string) {
    const cards = createCardStore(db, owner, () => clock.now);
    const store = createSyncStore(db, owner, cards.refresh, () => clock.now);
    return { cards, store, begin: () => sync.start(person.id, store, cards) };
  }

  const phone = {
    clock,
    net,
    db,
    owners,
    account,
    sync,
    others,
    people: others.people,
    profiles,
    missing,
    cards: null as unknown as CardStore,
    today: () => sadhanaDay(clock.now),
    // Signs in and waits until everything has been exchanged once.
    async signIn(person: Person) {
      phone.changeSession(person);
      const known = owners.find(person.id);
      const found = known ? null : (await account.loadAccount(person.id))!;
      const { cards, begin } = openCards(person, known?.owner ?? owners.claim(person.id, found!.profile, found!.goals, found!.cards));
      phone.cards = cards;
      begin();
      await sync.wake();
      return phone;
    },
    // Signs in with other people only, without cards.
    async meet(person: Person) {
      phone.changeSession(person);
      others.start(person.id);
      await others.people.load();
      return phone;
    },
    signOut(person: Person) {
      sync.stop();
      others.stop();
      owners.leave(person.id);
    },
    changeSession: (person: Person) => void kept.set('session', person.session),
    goals: () => db.getAllSync<{ day: string; goal: number }>('SELECT starts_on AS day, goal FROM mala_goals WHERE owner_id = ? ORDER BY starts_on', [phone.cards.owner]),
    days: () => db.getAllSync<{ date: string }>('SELECT card_date AS date FROM daily_cards WHERE owner_id = ? ORDER BY card_date', [phone.cards.owner]).map(({ date }) => phone.cards.getCard(date)),
  };
  return phone;
}

export type Phone = ReturnType<typeof createPhone>;
