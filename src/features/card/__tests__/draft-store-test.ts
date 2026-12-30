// src/features/card/__tests__/draft-store-test.ts
// Tests for drafts: they survive a restart, never count as part of a card, and go away when asked.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { openNodeDb } from '@/lib/db/__tests__/node-db';
import { migrate, migrations, prepareDatabase } from '@/lib/db/migrations';

import { createDraftStore } from '../draft-store';
import { openCards } from './open-cards';

const TODAY = '2026-12-29';
const place = { path: `/day/${TODAY}/hearing`, title: 'Lecture hearing', date: TODAY };
const goal = { path: '/goal', title: 'Your daily mala goal', date: null };
const value = { entries: [{ minutes: null, notes: 'Notes “with” quotes\nand 🙏', link: null }], open: 0 };

function start(path?: string) {
  const db = openNodeDb(path);
  prepareDatabase(db);
  const cards = openCards(db, () => new Date(2026, 11, 29, 20, 0));
  return { db, cards, drafts: createDraftStore(db, cards.owner) };
}

test('a draft survives closing the app', () => {
  const folder = mkdtempSync(join(tmpdir(), 'sadhana-'));
  try {
    const first = start(join(folder, 'test.db'));
    first.drafts.keep(place, value, 'before');
    first.db.close();
    const second = start(join(folder, 'test.db'));
    expect(second.drafts.list()).toEqual([place]);
    expect(second.drafts.read(place.path)).toEqual({ value, startedFrom: 'before' });
    second.db.close();
  } finally {
    rmSync(folder, { recursive: true });
  }
});

test('a draft never counts as a card and leaves nothing to send', () => {
  const { db, cards, drafts } = start();
  const before = cards.getCard(TODAY);
  drafts.keep(place, value, 'before');
  expect(cards.getCard(TODAY)).toBe(before);
  cards.updateCard(TODAY, { rounds: 1 });
  expect(cards.getCard(TODAY).hearing).toEqual([]);
  expect(db.getAllSync('SELECT * FROM hearing_entries', [])).toEqual([]);
});

test('each screen has one draft, the latest', () => {
  const { drafts } = start();
  drafts.keep(place, value, 'before');
  drafts.keep(goal, 8, 'before');
  drafts.keep(place, { entries: [], open: 0 }, 'after');
  expect(drafts.list()).toEqual([place, goal]);
  expect(drafts.read(place.path)).toEqual({ value: { entries: [], open: 0 }, startedFrom: 'after' });
  expect(drafts.read(goal.path)?.value).toBe(8);
});

test('removing one draft leaves the others', () => {
  const { drafts } = start();
  drafts.keep(place, value, 'before');
  drafts.keep(goal, 8, 'before');
  drafts.remove(place.path);
  drafts.remove('/day/2026-12-01/seva');
  expect(drafts.list()).toEqual([goal]);
  expect(drafts.read(place.path)).toBeNull();
});

test('screens hear only when a draft comes or goes, not at each letter', () => {
  const { drafts } = start();
  const listener = jest.fn();
  drafts.subscribe(listener);
  drafts.keep(place, 1, 'before');
  const list = drafts.list();
  drafts.keep(place, 2, 'before');
  expect(drafts.list()).toBe(list);
  expect(listener).toHaveBeenCalledTimes(1);
  drafts.remove(place.path);
  drafts.remove(place.path);
  expect(listener).toHaveBeenCalledTimes(2);
});

test('an open seva form from the time when seva had minutes opens with its words, and as unchanged as it was', () => {
  const db = openNodeDb();
  migrate(db, migrations.slice(0, 6));
  db.execSync("INSERT INTO owners (id) VALUES ('me')");
  const path = '/day/2026-12-29/seva';
  const content = JSON.stringify({ entries: [{ description: 'Kitchen, “for ever” 🙏', minutes: 30 }, { description: 'Garden', minutes: null }], open: 1, isNone: false });
  const startedFrom = JSON.stringify([false, [{ description: 'Kitchen', minutes: 30 }]]);
  db.runSync("INSERT INTO drafts (owner_id, path, title, card_date, content, started_from) VALUES ('me', ?, 'Seva', '2026-12-29', ?, ?)", [path, content, startedFrom]);
  db.runSync("INSERT INTO drafts (owner_id, path, title, card_date, content) VALUES ('me', ?, 'Reading', '2026-12-29', ?)", ['/day/2026-12-29/reading', JSON.stringify({ entries: [{ minutes: 5, book: null }], open: 0 })]);
  migrate(db);
  const drafts = createDraftStore(db, 'me');
  expect(drafts.read(path)).toEqual({ value: { entries: [{ description: 'Kitchen, “for ever” 🙏' }, { description: 'Garden' }], open: 1, isNone: false }, startedFrom: JSON.stringify([false, [{ description: 'Kitchen' }]]) });
  expect(drafts.read('/day/2026-12-29/reading')?.value).toEqual({ entries: [{ minutes: 5, book: null }], open: 0 });
});
