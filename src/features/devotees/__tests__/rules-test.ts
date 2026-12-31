// src/features/devotees/__tests__/rules-test.ts
// Tests for the order of the devotees, the week and day that open first, and the words of a row.
import type { News } from '@/features/comments/types';
import type { Link, LinkKind } from '@/features/people/types';

import { firstDay, noCard, sortDevotees, weekEndOf, weekOf } from '../rules';
import type { Devotee } from '../types';
import { sayBoxes, sayLastCard, sayOldDays } from '../words';

const link = (name: string, kind: LinkKind = 'mentor'): Link => ({ id: `${name} ${kind}`, iAmDevotee: false, person: { id: name, name, templeOrCity: null }, kind, status: 'active', iAsked: false, createdAt: '', closedAt: null });
const devotee = (id: string, lastCard: string | null, rounds: Devotee['rounds'] = {}): Devotee => ({ id, today: '2026-12-29', lastCard, streak: 0, rounds });
const news = (owner: string) => ({ owner }) as News;

test('new comments first, then the longest time without a card, then the name', () => {
  const list = [devotee('Arjun', '2026-12-29'), devotee('Hari', '2026-12-29'), devotee('Nanda', '2026-12-12'), devotee('Shyam', null), devotee('Vrinda', '2026-12-29')];
  const order = (all: News[]) => sortDevotees(['Vrinda', 'Hari', 'Shyam', 'Nanda', 'Arjun'].map((name) => link(name)), list, all).map(({ links }) => links[0].person.name);
  expect(order([])).toEqual(['Shyam', 'Nanda', 'Arjun', 'Hari', 'Vrinda']);
  expect(order([news('Vrinda'), news('Hari')])).toEqual(['Hari', 'Vrinda', 'Shyam', 'Nanda', 'Arjun']);
});

test('somebody with two links is there once, and somebody new is there without days', () => {
  const entries = sortDevotees([link('Arjun', 'counsellor'), link('Arjun'), link('Radha')], [devotee('Arjun', '2026-12-29')], []);
  expect(entries.map(({ links, devotee: known }) => [links.map(({ kind }) => kind), known?.id])).toEqual([
    [['mentor'], undefined],
    [['counsellor', 'mentor'], 'Arjun'],
  ]);
});

test('the week of a day is counted back from today', () => {
  const today = '2026-12-29';
  expect(weekEndOf(today, today)).toBe(today);
  expect(weekEndOf('2026-12-23', today)).toBe(today);
  expect(weekEndOf('2026-12-22', today)).toBe('2026-12-22');
  expect(weekEndOf('2026-10-01', today)).toBe('2026-10-06');
  expect(weekEndOf('2026-12-30', today)).toBe(today);
  expect(weekOf(today)).toEqual(['2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29']);
  for (const day of weekOf('2026-10-06')) expect(weekEndOf(day, today)).toBe('2026-10-06');
});

test('the newest filled day opens first, and a cleared card does not count', () => {
  const card = (date: string) => ({ ...noCard(date), rounds: 0 });
  expect(firstDay([card('2026-12-24'), card('2026-12-26'), noCard('2026-12-28')], '2026-12-29')).toBe('2026-12-26');
  expect(firstDay([{ ...noCard('2026-12-24'), noSeva: true }], '2026-12-29')).toBe('2026-12-24');
  expect(firstDay([noCard('2026-12-28')], '2026-12-29')).toBe('2026-12-29');
  expect(firstDay([], '2026-12-29')).toBe('2026-12-29');
});

test('what a row says', () => {
  const days = weekOf('2026-12-29');
  expect(sayLastCard({ lastCard: null }, days, '2026-12-29')).toBe('No card yet');
  expect(sayLastCard({ lastCard: '2026-12-12' }, days, '2026-12-29')).toBe('Last card 12 December');
  expect(sayLastCard({ lastCard: '2025-12-12' }, days, '2026-12-29')).toBe('Last card 12 December 2025');
  expect(sayLastCard({ lastCard: '2026-12-23' }, days, '2026-12-29')).toBeNull();
  expect(sayBoxes({ rounds: { '2026-12-23': { rounds: 12, malaGoal: 16 }, '2026-12-29': { rounds: 0, malaGoal: 8 } } }, days)).toBe('Wed: 12 of 16, Thu: not filled in, Fri: not filled in, Sat: not filled in, Sun: not filled in, Mon: not filled in, Tue: 0 of 8');
});

test('days that could not be fetched again are called old only without internet', () => {
  expect(sayOldDays('offline')).toBe('No internet. These days may be old.');
  expect(sayOldDays('down')).not.toMatch('No internet');
});
