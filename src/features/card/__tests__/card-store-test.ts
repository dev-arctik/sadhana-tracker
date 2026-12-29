// src/features/card/__tests__/card-store-test.ts
// Tests for saving cards and goals, run on a real SQLite database with the same tables as on the phone.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { openNodeDb } from '@/lib/db/__tests__/node-db';
import { migrate, migrations, prepareDatabase } from '@/lib/db/migrations';

import { createCardStore } from '../card-store';
import { createDraftStore } from '../draft-store';
import { saySevaRow } from '../summary';

let clock = new Date(2026, 11, 29, 20, 0);
const TODAY = '2026-12-29';
const YESTERDAY = '2026-12-28';

function start(path?: string) {
  const db = openNodeDb(path);
  prepareDatabase(db);
  return { db, store: createCardStore(db, () => clock) };
}

beforeEach(() => {
  clock = new Date(2026, 11, 29, 20, 0);
});

const full = {
  rounds: 16,
  wakeTime: '04:10',
  sleepTime: '21:45',
  phoneWasteMinutes: 25,
  reading: [
    { minutes: 45, book: 'Bhagavad-gītā As It Is' },
    { minutes: 10, book: null },
  ],
  hearing: [{ minutes: 60, notes: 'Class', link: 'https://example.com/a' }],
  seva: [{ description: 'Kitchen', minutes: null }],
  noSeva: false,
};

test('a filled card survives closing and opening the database', () => {
  const folder = mkdtempSync(join(tmpdir(), 'sadhana-'));
  try {
    const first = start(join(folder, 'test.db'));
    first.store.updateCard(TODAY, full);
    first.db.close();
    const second = start(join(folder, 'test.db'));
    expect(second.store.getCard(TODAY)).toEqual({ date: TODAY, malaGoal: 16, ...full });
    second.db.close();
  } finally {
    rmSync(folder, { recursive: true });
  }
});

test('empty and 0 stay apart', () => {
  const { store } = start();
  store.updateCard(TODAY, { rounds: 0, reading: [{ minutes: 0, book: null }] });
  expect(store.getCard(TODAY)).toMatchObject({ rounds: 0, phoneWasteMinutes: null, reading: [{ minutes: 0, book: null }], hearing: [] });
  store.updateCard(TODAY, { rounds: null, phoneWasteMinutes: 0 });
  expect(store.getCard(TODAY)).toMatchObject({ rounds: null, phoneWasteMinutes: 0 });
});

test('changing one part or one day leaves the rest alone', () => {
  const { store } = start();
  store.updateCard(TODAY, full);
  store.updateCard(YESTERDAY, { rounds: 4 });
  store.updateCard(YESTERDAY, { rounds: 5, seva: [{ description: 'Cleaning', minutes: 30 }] });
  store.updateCard(TODAY, { phoneWasteMinutes: 30 });
  expect(store.getCard(TODAY)).toEqual({ date: TODAY, malaGoal: 16, ...full, phoneWasteMinutes: 30 });
  expect(store.getCard(YESTERDAY)).toMatchObject({ rounds: 5, wakeTime: null, seva: [{ description: 'Cleaning', minutes: 30 }] });
});

test('every save marks the card for sending with a later edit time, even with a slow clock', () => {
  const { db, store } = start();
  const row = () => db.getFirstSync<{ edited_at: string; needs_sync: number }>('SELECT edited_at, needs_sync FROM daily_cards', [])!;
  store.updateCard(TODAY, { rounds: 1 });
  const first = row();
  db.execSync('UPDATE daily_cards SET needs_sync = 0');
  clock = new Date(clock.getTime() - 60_000);
  store.updateCard(TODAY, { rounds: 2 });
  expect(row().needs_sync).toBe(1);
  expect(Date.parse(row().edited_at)).toBe(Date.parse(first.edited_at) + 1);
});

test('saving without a change stores nothing', () => {
  const { db, store } = start();
  store.updateCard(TODAY, { rounds: null });
  expect(db.getAllSync('SELECT * FROM daily_cards', [])).toEqual([]);
});

test('a refused value leaves the whole card as it was', () => {
  const { store } = start();
  store.updateCard(TODAY, full);
  expect(() => store.updateCard(TODAY, { rounds: 501 })).toThrow(/0 to 500/);
  expect(() => store.updateCard(TODAY, { rounds: 3, seva: [{ description: ' ', minutes: 5 }] })).toThrow(/seva/);
  expect(() => store.updateCard(TODAY, { reading: Array(21).fill({ minutes: 1, book: null }) })).toThrow(/up to 20/);
  expect(store.getCard(TODAY)).toMatchObject(full);
});

test('seva not filled in, no seva, and a seva stay apart after a restart', () => {
  const folder = mkdtempSync(join(tmpdir(), 'sadhana-'));
  const kitchen = [{ description: 'Kitchen', minutes: null }];
  try {
    const first = start(join(folder, 'test.db'));
    first.store.updateCard('2026-12-27', { rounds: 1 });
    first.store.updateCard(YESTERDAY, { noSeva: true });
    first.store.updateCard(TODAY, { seva: kitchen });
    first.db.close();
    const { db, store } = start(join(folder, 'test.db'));
    const cards = ['2026-12-27', YESTERDAY, TODAY].map(store.getCard);
    expect(cards.map(({ noSeva, seva }) => ({ noSeva, seva }))).toEqual([
      { noSeva: false, seva: [] },
      { noSeva: true, seva: [] },
      { noSeva: false, seva: kitchen },
    ]);
    expect(cards.map(saySevaRow)).toEqual([null, 'None', 'Kitchen']);
    db.close();
  } finally {
    rmSync(folder, { recursive: true });
  }
});

test('seva can switch between all three states, and each switch is marked for sending', () => {
  const { db, store } = start();
  const none = { seva: [], noSeva: true };
  const some = { seva: full.seva, noSeva: false };
  const empty = { seva: [], noSeva: false };
  store.updateCard(TODAY, full);
  for (const state of [none, some, empty, none, empty, some, none]) {
    db.execSync('UPDATE daily_cards SET needs_sync = 0');
    store.updateCard(TODAY, state);
    expect(store.getCard(TODAY)).toMatchObject({ ...full, ...state });
    expect(db.getFirstSync('SELECT needs_sync FROM daily_cards', [])).toMatchObject({ needs_sync: 1 });
  }
});

test('no seva together with a seva is refused and loses nothing', () => {
  const { store } = start();
  store.updateCard(TODAY, full);
  expect(() => store.updateCard(TODAY, { noSeva: true })).toThrow(/not both/);
  expect(store.getCard(TODAY)).toMatchObject(full);
  store.updateCard(YESTERDAY, { noSeva: true });
  expect(() => store.updateCard(YESTERDAY, { seva: full.seva })).toThrow(/not both/);
  expect(store.getCard(YESTERDAY)).toMatchObject({ noSeva: true, seva: [] });
});

test('wrong times and wrong entries are refused when saving, not only on the screen', () => {
  const { store } = start();
  store.updateCard(TODAY, full);
  // Only the wake time is changed here: it is wrong together with the bed time that was already there.
  expect(() => store.updateCard(TODAY, { wakeTime: '16:10' })).toThrow(/am and pm/);
  expect(() => store.updateCard(TODAY, { sleepTime: '09:45' })).toThrow(/am and pm/);
  expect(() => store.updateCard(TODAY, { hearing: [...full.hearing, { minutes: 5, notes: null, link: 'https://' }] })).toThrow(/link/);
  expect(() => store.updateCard(TODAY, { hearing: [{ minutes: 5, notes: 'a'.repeat(2001), link: null }] })).toThrow(/2000/);
  expect(() => store.updateCard(TODAY, { reading: [{ minutes: 5, book: '' }] })).toThrow(/name of the book/);
  expect(store.getCard(TODAY)).toMatchObject(full);
});

test('a value from before a rule became stricter does not block the rest of the day', () => {
  const { db, store } = start();
  store.updateCard(TODAY, full);
  db.execSync("UPDATE daily_cards SET sleep_time = '13:30', wake_time = '16:00'");
  db.execSync("UPDATE hearing_entries SET link = 'https://'");
  store.updateCard(TODAY, { rounds: 17 });
  expect(store.getCard(TODAY)).toMatchObject({ rounds: 17, wakeTime: '16:00', hearing: [{ link: 'https://' }] });
});

test('a crash in the middle of saving leaves the old card and its mark', () => {
  const { db, store } = start();
  store.updateCard(TODAY, full);
  db.execSync('UPDATE daily_cards SET needs_sync = 0');
  db.execSync("CREATE TRIGGER stop BEFORE INSERT ON seva_entries BEGIN SELECT RAISE(ABORT, 'phone switched off'); END");
  expect(() => store.updateCard(TODAY, { rounds: 20 })).toThrow('phone switched off');
  expect(store.getCard(TODAY)).toMatchObject(full);
  expect(db.getFirstSync('SELECT needs_sync FROM daily_cards', [])).toMatchObject({ needs_sync: 0 });
});

test('screens hear about a change and get the same object until then', () => {
  const { store } = start();
  const listener = jest.fn();
  const stop = store.subscribe(listener);
  const before = store.getCard(TODAY);
  expect(store.getCard(TODAY)).toBe(before);
  store.updateCard(TODAY, { rounds: 1 });
  expect(listener).toHaveBeenCalledTimes(1);
  expect(store.getCard(TODAY)).not.toBe(before);
  stop();
  store.updateCard(TODAY, { rounds: 2 });
  expect(listener).toHaveBeenCalledTimes(1);
});

test('the rounds of all days follow every save, and other days keep the same object', () => {
  const { store } = start();
  store.updateCard(YESTERDAY, { rounds: 16 });
  const before = store.getAllRounds();
  const yesterday = store.getCard(YESTERDAY);
  expect(store.getAllRounds()).toBe(before);
  expect(() => store.updateCard(TODAY, { rounds: 501 })).toThrow();
  expect(store.getAllRounds()).toBe(before);
  store.updateCard(TODAY, { rounds: 3 });
  expect(store.getAllRounds()).not.toBe(before);
  expect(store.getAllRounds().get(TODAY)).toEqual({ rounds: 3, malaGoal: 16 });
  expect(store.getCard(YESTERDAY)).toBe(yesterday);
  store.setGoal(8);
  expect([...store.getAllRounds()]).toEqual([[YESTERDAY, { rounds: 16, malaGoal: 16 }], [TODAY, { rounds: 3, malaGoal: 8 }]]);
});

describe('goals', () => {
  test('start at 16, and a change counts from today on', () => {
    const { store } = start();
    store.updateCard(YESTERDAY, { rounds: 16 });
    store.updateCard(TODAY, { rounds: 4 });
    clock = new Date(2026, 11, 30, 9, 0);
    store.updateCard('2026-12-30', { rounds: 4 });
    store.setGoal(4);
    expect([YESTERDAY, TODAY, '2026-12-30', '2027-01-05'].map((day) => store.getCard(day).malaGoal)).toEqual([16, 16, 4, 4]);
  });

  test('a missed day filled later gets the goal of that time', () => {
    const { store } = start();
    clock = new Date(2027, 0, 10, 9, 0);
    store.setGoal(8);
    store.updateCard('2027-01-02', { rounds: 16 });
    store.updateCard('2026-11-01', { rounds: 1 });
    expect(store.getCard('2027-01-02').malaGoal).toBe(16);
    expect(store.getCard('2026-11-01').malaGoal).toBe(16);
  });

  test('a goal set at 1 am belongs to the day before', () => {
    const { db, store } = start();
    clock = new Date(2027, 0, 1, 1, 0);
    store.setGoal(8);
    expect(db.getAllSync('SELECT starts_on, goal FROM mala_goals ORDER BY starts_on', [])).toEqual([
      { starts_on: '2026-12-29', goal: 16 },
      { starts_on: '2026-12-31', goal: 8 },
    ]);
  });

  test('a goal left behind by a wrong clock does not hide the new one', () => {
    clock = new Date(2030, 0, 1, 9, 0);
    const { store } = start();
    clock = new Date(2026, 11, 29, 9, 0);
    store.setGoal(8);
    expect([TODAY, '2030-06-01'].map(store.getGoal)).toEqual([8, 8]);
  });

  test('outside 1 to 200 is refused', () => {
    const { store } = start();
    expect(() => store.setGoal(0)).toThrow(/1 to 200/);
    expect(() => store.setGoal(201)).toThrow(/1 to 200/);
    expect(store.getGoal(TODAY)).toBe(16);
  });
});

describe('the database', () => {
  test.each([
    "INSERT INTO daily_cards (owner_id, card_date, mala_goal, edited_at, rounds) SELECT id, '2026-12-29', 16, 'x', 501 FROM owners",
    "INSERT INTO daily_cards (owner_id, card_date, mala_goal, edited_at, phone_waste_minutes) SELECT id, '2026-12-29', 16, 'x', 1441 FROM owners",
    "INSERT INTO daily_cards (owner_id, card_date, mala_goal, edited_at, wake_time) SELECT id, '2026-12-29', 16, 'x', '24:10' FROM owners",
    "INSERT INTO daily_cards (owner_id, card_date, mala_goal, edited_at) SELECT id, '2026-02-30', 16, 'x' FROM owners",
    "INSERT INTO daily_cards (owner_id, card_date, mala_goal, edited_at) VALUES ('nobody', '2026-12-29', 16, 'x')",
    "INSERT INTO hearing_entries SELECT id, '2026-12-28', 1, 5, NULL, 'ftp://x' FROM owners",
    "INSERT INTO reading_entries SELECT id, '2026-12-28', 21, 5, NULL FROM owners",
    "INSERT INTO reading_entries SELECT id, '2026-12-28', 1, 5, printf('%.201c', 'a') FROM owners",
    "INSERT INTO hearing_entries SELECT id, '2026-12-28', 1, 5, printf('%.2001c', 'a'), NULL FROM owners",
    "INSERT INTO hearing_entries SELECT id, '2026-12-28', 1, 5, NULL, 'https://' || printf('%.493c', 'a') FROM owners",
    "INSERT INTO seva_entries SELECT id, '2026-12-28', 1, printf('%.301c', 'a'), NULL FROM owners",
    "INSERT INTO seva_entries SELECT id, '2026-12-28', 1, '  ', NULL FROM owners",
    "INSERT INTO reading_entries SELECT id, '2026-12-27', 1, 5, NULL FROM owners",
  ])('itself refuses: %s', (sql) => {
    const { db, store } = start();
    store.updateCard(YESTERDAY, { rounds: 1 });
    expect(() => db.execSync(sql)).toThrow(/constraint failed/);
  });

  test('itself allows texts of the longest length', () => {
    const { store } = start();
    const longest = {
      reading: [{ minutes: 5, book: 'a'.repeat(200) }],
      hearing: [{ minutes: 5, notes: 'a'.repeat(2000), link: `https://a.in/${'a'.repeat(487)}` }],
      seva: [{ minutes: 5, description: 'a'.repeat(300) }],
    };
    store.updateCard(TODAY, longest);
    expect(store.getCard(TODAY)).toMatchObject(longest);
  });

  // Written as SQL, because the store of today no longer knows the older tables.
  test.each([1, 2])('a phone with version %i keeps its cards and gets the new parts', (version) => {
    const db = openNodeDb();
    migrate(db, migrations.slice(0, version));
    db.execSync(`
      INSERT INTO owners (id) VALUES ('me');
      INSERT INTO mala_goals (owner_id, starts_on, goal) VALUES ('me', '2026-12-28', 16);
      INSERT INTO daily_cards (owner_id, card_date, mala_goal, rounds, edited_at, needs_sync) VALUES ('me', '2026-12-28', 16, 0, '2026-12-28T10:00:00.000Z', 0);
      INSERT INTO daily_cards (owner_id, card_date, mala_goal, rounds, wake_time, sleep_time, phone_waste_minutes, edited_at) VALUES ('me', '2026-12-29', 16, 16, '04:10', '21:45', 25, '2026-12-29T10:00:00.000Z');
      INSERT INTO reading_entries VALUES ('me', '2026-12-29', 1, 45, 'Bhagavad-gītā As It Is'), ('me', '2026-12-29', 2, 10, NULL);
      INSERT INTO hearing_entries VALUES ('me', '2026-12-29', 1, 60, 'Class', 'https://example.com/a');
      INSERT INTO seva_entries VALUES ('me', '2026-12-29', 1, 'Kitchen', NULL);
    `);
    prepareDatabase(db);
    const store = createCardStore(db, () => clock);
    expect(store.owner).toBe('me');
    expect(store.getCard(TODAY)).toEqual({ date: TODAY, malaGoal: 16, ...full });
    expect(store.getCard(YESTERDAY)).toMatchObject({ rounds: 0, seva: [], noSeva: false });
    expect(db.getAllSync('SELECT needs_sync FROM daily_cards ORDER BY card_date', [])).toEqual([{ needs_sync: 0 }, { needs_sync: 1 }]);
    expect(createDraftStore(db, store.owner).list()).toEqual([]);
    store.updateCard(YESTERDAY, { noSeva: true });
    expect(store.getCard(YESTERDAY).noSeva).toBe(true);
  });

  test('itself refuses no seva together with a seva, in both orders', () => {
    const { db, store } = start();
    store.updateCard(TODAY, { seva: full.seva });
    store.updateCard(YESTERDAY, { noSeva: true });
    expect(() => db.execSync(`UPDATE daily_cards SET no_seva = 1 WHERE card_date = '${TODAY}'`)).toThrow(/constraint failed/);
    expect(() => db.execSync(`INSERT INTO seva_entries SELECT id, '${YESTERDAY}', 1, 'Kitchen', NULL FROM owners`)).toThrow(/constraint failed/);
    expect(() => db.execSync(`UPDATE daily_cards SET no_seva = 2 WHERE card_date = '${YESTERDAY}'`)).toThrow(/constraint failed/);
  });

  test('an update runs only the new steps and keeps the data', () => {
    const { db, store } = start();
    store.updateCard(TODAY, full);
    migrate(db, [...migrations, 'ALTER TABLE daily_cards ADD COLUMN extra TEXT']);
    migrate(db, [...migrations, 'ALTER TABLE daily_cards ADD COLUMN extra TEXT']);
    expect(db.getFirstSync('PRAGMA user_version', [])).toMatchObject({ user_version: migrations.length + 1 });
    expect(createCardStore(db, () => clock).getCard(TODAY)).toMatchObject(full);
  });

  test('a failed step changes nothing', () => {
    const { db } = start();
    expect(() => migrate(db, [...migrations, 'CREATE TABLE half (id TEXT); this is not sql'])).toThrow();
    expect(db.getFirstSync('PRAGMA user_version', [])).toMatchObject({ user_version: migrations.length });
    expect(db.getAllSync("SELECT name FROM sqlite_master WHERE name = 'half'", [])).toEqual([]);
  });

  test('a second start keeps the same owner', () => {
    const { db } = start();
    createCardStore(db, () => clock);
    expect(db.getAllSync('SELECT id, account_id FROM owners', [])).toEqual([{ id: expect.stringMatching(/^[0-9a-f]{32}$/), account_id: null }]);
  });
});
