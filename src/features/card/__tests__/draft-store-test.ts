// src/features/card/__tests__/draft-store-test.ts
// Tests for drafts: they survive a restart, never count as part of a card, and go away when asked.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { openNodeDb } from '@/lib/db/__tests__/node-db';
import { prepareDatabase } from '@/lib/db/migrations';

import { createCardStore } from '../card-store';
import { createDraftStore } from '../draft-store';

const TODAY = '2026-12-29';
const place = { path: `/day/${TODAY}/hearing`, title: 'Lecture hearing', date: TODAY };
const goal = { path: '/goal', title: 'Your daily mala goal', date: null };
const value = { entries: [{ minutes: null, notes: 'Notes “with” quotes\nand 🙏', link: null }], open: 0 };

function start(path?: string) {
  const db = openNodeDb(path);
  prepareDatabase(db);
  const cards = createCardStore(db, () => new Date(2026, 11, 29, 20, 0));
  return { db, cards, drafts: createDraftStore(db, cards.owner) };
}

test('a draft survives closing the app', () => {
  const folder = mkdtempSync(join(tmpdir(), 'sadhana-'));
  try {
    const first = start(join(folder, 'test.db'));
    first.drafts.keep(place, value);
    first.db.close();
    const second = start(join(folder, 'test.db'));
    expect(second.drafts.list()).toEqual([place]);
    expect(second.drafts.read(place.path)).toEqual(value);
    second.db.close();
  } finally {
    rmSync(folder, { recursive: true });
  }
});

test('a draft never counts as a card and leaves nothing to send', () => {
  const { db, cards, drafts } = start();
  const before = cards.getCard(TODAY);
  drafts.keep(place, value);
  expect(cards.getCard(TODAY)).toBe(before);
  cards.updateCard(TODAY, { rounds: 1 });
  expect(cards.getCard(TODAY).hearing).toEqual([]);
  expect(db.getAllSync('SELECT * FROM hearing_entries', [])).toEqual([]);
});

test('each screen has one draft, the latest', () => {
  const { drafts } = start();
  drafts.keep(place, value);
  drafts.keep(goal, 8);
  drafts.keep(place, { entries: [], open: 0 });
  expect(drafts.list()).toEqual([place, goal]);
  expect(drafts.read(place.path)).toEqual({ entries: [], open: 0 });
  expect(drafts.read(goal.path)).toBe(8);
});

test('removing one draft leaves the others', () => {
  const { drafts } = start();
  drafts.keep(place, value);
  drafts.keep(goal, 8);
  drafts.remove(place.path);
  drafts.remove('/day/2026-12-01/seva');
  expect(drafts.list()).toEqual([goal]);
  expect(drafts.read(place.path)).toBeNull();
});

test('screens hear only when a draft comes or goes, not at each letter', () => {
  const { drafts } = start();
  const listener = jest.fn();
  drafts.subscribe(listener);
  drafts.keep(place, 1);
  const list = drafts.list();
  drafts.keep(place, 2);
  expect(drafts.list()).toBe(list);
  expect(listener).toHaveBeenCalledTimes(1);
  drafts.remove(place.path);
  drafts.remove(place.path);
  expect(listener).toHaveBeenCalledTimes(2);
});
