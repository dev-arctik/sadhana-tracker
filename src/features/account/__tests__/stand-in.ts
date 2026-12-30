// src/features/account/__tests__/stand-in.ts
// Test helper: a phone with the real database rules, the real store and the real Supabase library. Only the server and the browser are played.
import { type CardStore, createCardStore } from '@/features/card/card-store';
import { createDraftStore, type DraftStore } from '@/features/card/draft-store';
import { NOTHING_LEFT } from '@/features/sync/sync';
import { connect } from '@/lib/connect';
import { sadhanaDay } from '@/lib/dates';
import { openNodeDb } from '@/lib/db/__tests__/node-db';
import { prepareDatabase } from '@/lib/db/migrations';

import { createStandInAuth } from '../../../../dev/stand-in-auth';
import { createAccountServer } from '../account-server';
import { createAccountStore } from '../account-store';
import { createOwners } from '../owners';

export const ANANDA = '11111111-1111-4111-8111-111111111111';
export const GOVINDA = '22222222-2222-4222-8222-222222222222';

type Row = Record<string, unknown>;

// The server keeps its data over several starts of the app, and so does the phone.
export function createWorld() {
  // The server has its own clock when a test sets one.
  const clock: { now: Date; server?: Date } = { now: new Date(2026, 11, 29, 20, 0) };
  const auth = createStandInAuth(() => Date.now());
  // loseAnswer: the server does its work, but the phone never hears of it. renewing: a renewal of the session waits for this.
  const net = { online: true, broken: false, loseAnswer: false, renewing: null as Promise<void> | null, requests: [] as string[] };
  const people = new Map<string, { profile: Row; goals: Row[]; photo: string | null; cards?: Row[] }>();
  // Sync has its own tests with the real database. Here it only says what is left to send.
  const sync = { open: null as string | null, left: NOTHING_LEFT };
  const db = openNodeDb();
  prepareDatabase(db);
  const phone = new Map<string, string>();

  const ask = (async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = new URL(String(input));
    net.requests.push(url.pathname);
    if (!net.online) throw new TypeError('Network request failed');
    if (net.broken) return new Response('{"message":"down"}', { status: 503 });
    const headers = new Headers(init.headers);
    const token = headers.get('authorization')?.replace('Bearer ', '') ?? null;
    const body = init.body ? JSON.parse(String(init.body)) : {};
    if (url.searchParams.get('grant_type') === 'refresh_token') await net.renewing;
    const answer = auth.handle({ method: init.method ?? 'GET', path: url.pathname, query: url.searchParams, body, token });
    if (answer) return new Response(answer.body ? JSON.stringify(answer.body) : null, { status: answer.status, headers: { 'content-type': 'application/json' } });
    if (auth.isRefused(token)) return new Response('{"code":"PGRST303","message":"JWT expired"}', { status: 401, headers: { 'content-type': 'application/json' } });
    const user = auth.whoIs(token);
    const known = user ? people.get(user) : undefined;
    const reply = (value: unknown, status = 200) => new Response(value === null ? null : JSON.stringify(value), { status, headers: { 'content-type': 'application/json' } });
    if (url.pathname === '/rest/v1/profiles') return reply(known ? [known.profile] : []);
    if (url.pathname === '/rest/v1/mala_goals') {
      const goals = known?.goals ?? [];
      return new Response(JSON.stringify(goals), { headers: { 'content-type': 'application/json', 'content-range': `0-${goals.length - 1}/${goals.length}` } });
    }
    // All cards come in the first part.
    if (url.pathname === '/rest/v1/rpc/my_cards') return reply(body.p_after ? [] : (known?.cards ?? []));
    if (url.pathname === '/rest/v1/rpc/create_profile') {
      if (!user) return reply({ message: 'not_signed_in' }, 403);
      if (known) return reply({ code: '23505', message: 'duplicate key value' }, 409);
      // The same as in the real function, which has its own tests in supabase/tests/020_start.sql.
      const today = sadhanaDay(clock.server ?? clock.now);
      const past = body.p_past_goals as { starts_on: string }[];
      if (past.some(({ starts_on }) => starts_on > today)) return reply({ code: 'P0001', message: 'date_in_future' }, 400);
      if (past.some(({ starts_on }) => starts_on < '2000-01-01')) return reply({ code: '23514', message: 'violates check constraint' }, 400);
      people.set(user, {
        profile: { display_name: body.p_name, temple_or_city: body.p_temple_or_city, role: body.p_role },
        goals: [...past.filter(({ starts_on }) => starts_on !== today), { starts_on: today, goal: body.p_goal }],
        photo: body.p_photo,
      });
      if (net.loseAnswer) throw new TypeError('Network request failed');
      return reply(null, 204);
    }
    if (url.pathname === '/rest/v1/rpc/delete_my_account') {
      if (!user) return reply({ message: 'not_signed_in' }, 403);
      people.delete(user);
      auth.remove(user);
      // The connection breaks for good, so asking again does not help either.
      if (net.loseAnswer) net.online = false;
      if (net.loseAnswer) throw new TypeError('Network request failed');
      return reply(null, 204);
    }
    throw new Error(`The stand-in does not know ${url.pathname}.`);
  }) as typeof fetch;

  // One start of the app. The person in front of the browser is chosen for each start.
  function startApp({ withServer = true } = {}) {
    const storage = {
      getItem: (key: string) => phone.get(key) ?? null,
      setItem: async (key: string, value: string) => void phone.set(key, value),
      removeItem: async (key: string) => void phone.delete(key),
    };
    const connection = connect({ url: 'https://sadhana.example.com', key: 'publishable', storage, fetch: ask });
    const { client } = connection;
    // The tests renew a session themselves, at the moment they want to look at.
    void client.auth.stopAutoRefresh();
    const server = createAccountServer(connection);
    const opened: { cards: CardStore | null; drafts: DraftStore | null } = { cards: null, drafts: null };
    const browser = { answer: async (address: string): Promise<string | null> => auth.agree(new URL(address).searchParams, ANANDA) };
    const store = createAccountStore({
      server: withServer ? server : null,
      owners: createOwners(db, () => clock.now),
      openStores: (owner) => {
        opened.cards = createCardStore(db, owner, () => clock.now);
        opened.drafts = createDraftStore(db, owner);
        return opened.cards;
      },
      sync: { start: (account) => void (sync.open = account), stop: () => void (sync.open = null), left: () => sync.left, finish: async () => sync.left },
      openBrowser: (address) => browser.answer(address),
      now: () => clock.now,
    });
    const as = (user: string) => {
      browser.answer = async (address) => auth.agree(new URL(address).searchParams, user);
    };
    return { store, client, browser, as, opened };
  }

  return { auth, net, people, sync, db, phone, clock, startApp };
}
