// src/features/account/__tests__/delete-test.ts
// Tests for deleting the account: the phone removes everything of this account only after a clear answer of the server, and never anything of another account.
import { MESSAGES } from '../account-server';
import { UNKNOWN } from '../account-store';
import type { StartAnswers } from '../types';
import { ANANDA, createWorld, GOVINDA } from './stand-in';

const TODAY = '2026-12-29';
const answers: StartAnswers = { step: 3, name: 'Ananda', templeOrCity: '', photo: null, role: 'devotee', goal: 16 };

type World = ReturnType<typeof createWorld>;

beforeEach(() => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  jest.restoreAllMocks();
});

// Every table with something about a person, and how many rows are there.
const TABLES = ['owners', 'daily_cards', 'mala_goals', 'drafts', 'start_answers', 'closed_notices', 'reminders'];
const count = ({ db }: World) => Object.fromEntries(TABLES.map((table) => [table, db.getFirstSync<{ count: number }>(`SELECT count(*) AS count FROM ${table}`, [])!.count]));

// A person with something in every table of the phone. The card was never sent.
async function useApp(world: World, user: string) {
  const app = world.startApp();
  app.as(user);
  await app.store.signIn();
  expect(await app.store.finishStart(answers)).toBeNull();
  app.opened.cards!.updateCard(TODAY, { rounds: 12 });
  app.opened.drafts!.keep({ path: '/goal', title: 'Goal', date: null }, 20, '16');
  world.db.runSync('INSERT OR IGNORE INTO start_answers (account_id, content) VALUES (?, ?)', [user, '{}']);
  world.db.runSync('INSERT INTO closed_notices (account_id, notice) VALUES (?, ?)', [user, 'offer']);
  world.db.runSync('INSERT INTO reminders (account_id, since, time) VALUES (?, ?, ?)', [user, TODAY, '21:00']);
  return app;
}

test('everything of the account goes, and another account on this phone keeps all it has', async () => {
  const world = createWorld();
  const first = await useApp(world, GOVINDA);
  world.sync.left = { days: [TODAY], goal: null, ready: { cards: 1, goals: 0 }, offline: true };
  const before = count(world);
  expect(Object.values(before).every((rows) => rows > 0)).toBe(true);
  world.db.runSync('UPDATE daily_cards SET needs_sync = 1', []);
  await first.store.signOut();
  const other = count(world);

  world.sync.left = { days: [], goal: null, ready: { cards: 0, goals: 0 }, offline: false };
  const app = await useApp(world, ANANDA);
  expect(await app.store.deleteAccount()).toBeNull();
  expect(app.store.getState()).toMatchObject({ step: 'signIn', busy: false, problem: MESSAGES.deleted });
  expect(count(world)).toEqual(other);
  expect(world.sync.open).toBeNull();
  expect(world.startApp().store.getState().step).toBe('signIn');
});

test.each(['offline', 'broken'] as const)('nothing is removed when the server is %s', async (trouble) => {
  const world = createWorld();
  const app = await useApp(world, ANANDA);
  const before = count(world);
  if (trouble === 'offline') world.net.online = false;
  else world.net.broken = true;
  expect(await app.store.deleteAccount()).toBe(`${trouble === 'offline' ? MESSAGES.offline : MESSAGES.serverDown} Nothing was deleted.`);
  expect(app.store.getState().step).toBe('ready');
  expect(count(world)).toEqual(before);
});

test('when the answer is lost, nothing is removed until the server has said it', async () => {
  const world = createWorld();
  const app = await useApp(world, ANANDA);
  const before = count(world);
  world.net.loseAnswer = true;
  expect(await app.store.deleteAccount()).toBe(UNKNOWN);
  expect(await app.store.checkDeleted()).toBe(UNKNOWN);
  expect(count(world)).toEqual(before);
  world.net.online = true;
  expect(await app.store.checkDeleted()).toBeNull();
  expect(app.store.getState()).toMatchObject({ step: 'signIn', problem: MESSAGES.deleted });
  expect(Object.values(count(world)).every((rows) => rows === 0)).toBe(true);
});

test('another phone removes its cards only after a clear answer', async () => {
  const world = createWorld();
  const app = await useApp(world, ANANDA);
  const before = count(world);
  // A profile that could not be found is not proof enough while the account is there.
  await app.store.lookIfGone(ANANDA);
  expect(app.store.getState().step).toBe('ready');

  world.auth.remove(ANANDA);
  world.net.online = false;
  await app.store.lookIfGone(ANANDA);
  world.net.online = true;
  world.net.broken = true;
  await app.store.lookIfGone(ANANDA);
  expect(app.store.getState().step).toBe('ready');
  expect(count(world)).toEqual(before);

  world.net.broken = false;
  await app.store.lookIfGone(ANANDA);
  expect(app.store.getState()).toMatchObject({ step: 'signIn', problem: MESSAGES.gone });
  expect(Object.values(count(world)).every((rows) => rows === 0)).toBe(true);
});
