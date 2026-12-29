// src/features/progress/__tests__/week-cells-test.ts
// Tests for the week table and the marks of a day: not filled in, none and a number must stay apart, on the screen and when read aloud.
import { dayState, sayDayRounds } from '@/features/card/summary';
import type { Card } from '@/features/card/types';

import { sayWeekCells, weekCells } from '../week-cells';

const empty: Card = { date: '2026-12-29', malaGoal: 16, rounds: null, wakeTime: null, sleepTime: null, phoneWasteMinutes: null, reading: [], hearing: [], seva: [], noSeva: false };
const shorts = (card: Partial<Card>) => weekCells({ ...empty, ...card }, false).map(({ short }) => short);

test('an empty card has no numbers', () => {
  expect(shorts({})).toEqual([null, null, null, null, null, null]);
  expect(sayWeekCells(weekCells(empty, false))).toBe('Not filled in: Reading, Hearing, Seva, Woke, Slept, Phone.');
});

test('0 is shown as 0, also for "No seva today"', () => {
  const card = { reading: [{ minutes: 0, book: null }], noSeva: true, phoneWasteMinutes: 0 };
  expect(shorts(card)).toEqual(['0', null, '0', null, null, '0']);
});

test('adds up entries, always in minutes', () => {
  const card: Partial<Card> = {
    reading: [
      { minutes: 45, book: null },
      { minutes: 30, book: null },
    ],
    hearing: [{ minutes: 60, notes: null, link: null }],
    seva: [
      { description: 'Kitchen', minutes: 120 },
      { description: 'Garden', minutes: null },
    ],
    wakeTime: '04:10',
    sleepTime: '22:15',
  };
  expect(shorts(card)).toEqual(['75', '60', '120', '4:10', '10:15', null]);
  expect(sayWeekCells(weekCells({ ...empty, ...card }, false))).toBe('Reading 1 h 15 min. Hearing 1 h. Seva 2 h. Woke 4:10 am. Slept 10:15 pm. Not filled in: Phone.');
  expect(weekCells({ ...empty, ...card }, true).map(({ short }) => short)).toEqual(['75', '60', '120', '04:10', '22:15', null]);
});

test('half past midnight and half past noon look different', () => {
  const halves = (is24: boolean) => weekCells({ ...empty, wakeTime: '12:30', sleepTime: '00:30' }, is24).flatMap((cell) => (cell.short === null ? [] : [[cell.short, cell.half]]));
  expect(halves(false)).toEqual([['12:30', 'pm'], ['12:30', 'am']]);
  expect(halves(true)).toEqual([['12:30', null], ['00:30', null]]);
});

test('a seva without a time is not an empty one', () => {
  expect(shorts({ seva: [{ description: 'Kitchen', minutes: null }] })[2]).toBe('Yes');
});

test('every kind of day has its own mark and its own words', () => {
  const day = (rounds: number | null) => ({ rounds, malaGoal: 16 });
  expect([undefined, day(null), day(0), day(1), day(15), day(16), day(17)].map(dayState)).toEqual(['empty', 'empty', 'zero', 'below', 'below', 'met', 'met']);
  expect([undefined, day(null), day(0), day(16)].map((one) => sayDayRounds(one, false))).toEqual(['rounds not filled in', 'rounds not filled in', '0 of 16 rounds, goal not met', '16 of 16 rounds, goal met']);
  expect([undefined, day(null), day(0), day(4), day(16)].map((one) => sayDayRounds(one, true))).toEqual(['rounds not filled in', 'rounds not filled in', '0 of 16 rounds so far', '4 of 16 rounds so far', '16 of 16 rounds, goal met']);
});
