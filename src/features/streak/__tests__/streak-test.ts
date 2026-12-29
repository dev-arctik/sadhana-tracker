// src/features/streak/__tests__/streak-test.ts
// Runs the shared streak cases against the phone's rule, on plain lists and on a real database. The server function must pass the same file.
import { createCardStore } from '@/features/card/card-store';
import type { AllRounds } from '@/features/card/types';
import { openNodeDb } from '@/lib/db/__tests__/node-db';
import { prepareDatabase } from '@/lib/db/migrations';

import shared from '../../../../shared/streak-cases.json';
import { malaStreak, monthNumbers, sayStreak } from '../streak';

type Row = { card_date: string; mala_goal: number; rounds: number | null };

const toMap = (cards: Row[]): AllRounds => new Map(cards.map((card) => [card.card_date, { rounds: card.rounds, malaGoal: card.mala_goal }]));

describe('the shared streak cases', () => {
  test.each(shared.cases.map((one) => [one.name, one] as const))('%s', (_name, { today, cards, streak }) => {
    expect(malaStreak(toMap(cards), today)).toBe(streak);

    const db = openNodeDb();
    prepareDatabase(db);
    const store = createCardStore(db, () => new Date(2026, 0, 1, 12));
    for (const { card_date, mala_goal, rounds } of cards as Row[]) {
      db.runSync("INSERT INTO daily_cards (owner_id, card_date, mala_goal, rounds, edited_at) VALUES (?, ?, ?, ?, 'x')", [store.owner, card_date, mala_goal, rounds]);
    }
    expect(malaStreak(store.getAllRounds(), today)).toBe(streak);
  });
});

test('ten years of cards are counted within a moment', () => {
  const db = openNodeDb();
  prepareDatabase(db);
  const store = createCardStore(db, () => new Date(2026, 11, 29, 12));
  db.runSync(
    `WITH RECURSIVE days (day) AS (SELECT '2017-01-01' UNION ALL SELECT date(day, '+1 day') FROM days WHERE day < '2026-12-29')
     INSERT INTO daily_cards (owner_id, card_date, mala_goal, rounds, edited_at) SELECT ?, day, 16, 16, 'x' FROM days`,
    [store.owner],
  );
  const start = performance.now();
  expect(malaStreak(store.getAllRounds(), '2026-12-29')).toBe(3650);
  // Far more than it needs. It only fails when the rule starts to read the database day by day or worse.
  expect(performance.now() - start).toBeLessThan(200);
});

describe('through the real store', () => {
  let clock = new Date(2026, 11, 29, 20, 0);
  const start = (installed = new Date(2026, 11, 29, 20, 0)) => {
    clock = installed;
    const db = openNodeDb();
    prepareDatabase(db);
    const store = createCardStore(db, () => clock);
    return { store, streak: (today = '2026-12-29') => malaStreak(store.getAllRounds(), today) };
  };

  test('meeting the goal raises it, a missed day breaks it, and filling that day repairs it', () => {
    const { store, streak } = start();
    expect(streak()).toBe(0);
    for (const day of ['2026-12-25', '2026-12-26', '2026-12-28']) store.updateCard(day, { rounds: 16 });
    expect(streak()).toBe(1);
    store.updateCard('2026-12-29', { rounds: 15 });
    expect(streak()).toBe(1);
    store.updateCard('2026-12-29', { rounds: 16 });
    expect(streak()).toBe(2);
    store.updateCard('2026-12-27', { rounds: 16 });
    expect(streak()).toBe(5);
    store.updateCard('2026-12-27', { rounds: null });
    expect(streak()).toBe(2);
  });

  test('filling in something else than rounds does not count', () => {
    const { store, streak } = start();
    store.updateCard('2026-12-29', { phoneWasteMinutes: 0 });
    expect(streak()).toBe(0);
  });

  test('a new goal counts from today on, and the streak follows', () => {
    const { store, streak } = start(new Date(2026, 11, 20, 9, 0));
    clock = new Date(2026, 11, 29, 20, 0);
    for (const day of ['2026-12-27', '2026-12-28', '2026-12-29']) store.updateCard(day, { rounds: 16 });
    expect(streak()).toBe(3);
    store.setGoal(20);
    expect(streak()).toBe(2);
    store.setGoal(4);
    expect(streak()).toBe(3);
    // An earlier day that is filled in only now still has the goal of that time.
    store.updateCard('2026-12-26', { rounds: 4 });
    expect(streak()).toBe(3);
    store.updateCard('2026-12-30', { rounds: 4 });
    expect(streak('2026-12-30')).toBe(4);
  });

  test('the goal chosen on the very first day also counts for the empty days before it', () => {
    const { store, streak } = start();
    store.setGoal(4);
    for (const day of ['2026-12-28', '2026-12-29']) store.updateCard(day, { rounds: 4 });
    expect(streak()).toBe(2);
  });
});

test('what a streak says', () => {
  expect([0, 1, 2, 365].map(sayStreak)).toEqual(['No streak yet', '1-day streak', '2-day streak', '365-day streak']);
});

describe('the numbers of a month', () => {
  const all = toMap([
    { card_date: '2026-11-28', mala_goal: 16, rounds: null },
    { card_date: '2026-11-29', mala_goal: 16, rounds: 16 },
    { card_date: '2026-12-01', mala_goal: 16, rounds: 20 },
    { card_date: '2026-12-02', mala_goal: 16, rounds: 9 },
    { card_date: '2026-12-04', mala_goal: 16, rounds: 16 },
    { card_date: '2026-12-05', mala_goal: 16, rounds: 12 },
    { card_date: '2026-12-06', mala_goal: 16, rounds: 16 },
  ]);

  test('today counts only once its goal is met, and later days never', () => {
    expect(monthNumbers(all, '2026-12', '2026-12-05')).toEqual({ met: 2, counted: 4, rounds: 57 });
    expect(monthNumbers(all, '2026-12', '2026-12-06')).toEqual({ met: 3, counted: 6, rounds: 73 });
  });

  test('days before the first filled day are left out', () => {
    expect(monthNumbers(all, '2026-11', '2026-12-05')).toEqual({ met: 1, counted: 2, rounds: 16 });
    expect(monthNumbers(all, '2026-10', '2026-12-05')).toEqual({ met: 0, counted: 0, rounds: null });
    expect(monthNumbers(new Map(), '2026-12', '2026-12-05')).toEqual({ met: 0, counted: 0, rounds: null });
  });

  test('0 rounds is a number, not filled in is none', () => {
    expect(monthNumbers(toMap([{ card_date: '2026-12-01', mala_goal: 16, rounds: 0 }]), '2026-12', '2026-12-02')).toEqual({ met: 0, counted: 1, rounds: 0 });
  });
});
