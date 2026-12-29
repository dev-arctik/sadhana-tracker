// src/features/card/card-store.ts
// Reads and writes daily cards and goals in the phone's database, and tells the screens when something changed.
// Everything is saved here first and marked needs_sync, so sync (phase 4) can send it later.
import { sadhanaDay } from '@/lib/dates';
import type { Db } from '@/lib/db/types';

import { checkCard, checkGoal, ValueProblem } from './limits';
import type { AllRounds, Card, CardValues, DayRounds, Hearing, Reading, Seva } from './types';

const DEFAULT_GOAL = 16;

type CardRow = {
  mala_goal: number;
  rounds: number | null;
  wake_time: string | null;
  sleep_time: string | null;
  phone_waste_minutes: number | null;
  no_seva: number;
  edited_at: string;
};

// There is no sign-in yet, so the first start makes one local owner with the default goal.
function findOrCreateOwner(db: Db, today: string): string {
  const find = () => db.getFirstSync<{ id: string }>('SELECT id FROM owners LIMIT 1', [])?.id;
  if (!find()) {
    db.withTransactionSync(() => {
      db.runSync('INSERT INTO owners (id) VALUES (lower(hex(randomblob(16))))', []);
      db.runSync('INSERT INTO mala_goals (owner_id, starts_on, goal) VALUES (?, ?, ?)', [find()!, today, DEFAULT_GOAL]);
    });
  }
  return find()!;
}

export function createCardStore(db: Db, now: () => Date = () => new Date()) {
  const owner = findOrCreateOwner(db, sadhanaDay(now()));
  const listeners = new Set<() => void>();
  // The same object is returned until something is saved, which is how React knows that nothing changed.
  const cards = new Map<string, Card>();
  // The rounds of every day, read once and then kept up to date. The streak and the month need many days at a time, and must stay quick with years of cards.
  let allRounds: AllRounds | null = null;

  const changed = () => listeners.forEach((listener) => listener());

  function readAllRounds(): AllRounds {
    const rows = db.getAllSync<DayRounds & { date: string }>('SELECT card_date AS date, rounds, mala_goal AS malaGoal FROM daily_cards WHERE owner_id = ?', [owner]);
    return new Map(rows.map(({ date, rounds, malaGoal }) => [date, { rounds, malaGoal }]));
  }

  // The latest goal that started on or before that day. Days before the first goal use the first one. The server's save_card uses the same rule.
  function goalFor(date: string): number {
    const row = db.getFirstSync<{ goal: number }>(
      'SELECT goal FROM mala_goals WHERE owner_id = ? ORDER BY starts_on <= ? DESC, abs(julianday(starts_on) - julianday(?)) LIMIT 1',
      [owner, date, date],
    );
    return row?.goal ?? DEFAULT_GOAL;
  }

  const findRow = (date: string) =>
    db.getFirstSync<CardRow>('SELECT mala_goal, rounds, wake_time, sleep_time, phone_waste_minutes, no_seva, edited_at FROM daily_cards WHERE owner_id = ? AND card_date = ?', [owner, date]);

  function readCard(date: string): Card {
    const row = findRow(date);
    const entries = <Entry>(table: string, columns: string) => db.getAllSync<Entry>(`SELECT ${columns} FROM ${table} WHERE owner_id = ? AND card_date = ? ORDER BY position`, [owner, date]);
    return {
      date,
      malaGoal: row?.mala_goal ?? goalFor(date),
      rounds: row?.rounds ?? null,
      wakeTime: row?.wake_time ?? null,
      sleepTime: row?.sleep_time ?? null,
      phoneWasteMinutes: row?.phone_waste_minutes ?? null,
      reading: entries<Reading>('reading_entries', 'minutes, book'),
      hearing: entries<Hearing>('hearing_entries', 'minutes, notes, link'),
      seva: entries<Seva>('seva_entries', 'description, minutes'),
      noSeva: row?.no_seva === 1,
    };
  }

  function writeCard(card: Card) {
    const lastEdit = findRow(card.date)?.edited_at;
    // Always later than the last known edit, so a phone with a slow clock can still correct a card.
    const editedAt = new Date(Math.max(now().getTime(), lastEdit ? Date.parse(lastEdit) + 1 : 0)).toISOString();
    const key = [owner, card.date];

    // The old entries go first, because the database refuses "no seva" while there still are seva entries.
    for (const table of ['reading_entries', 'hearing_entries', 'seva_entries']) {
      db.runSync(`DELETE FROM ${table} WHERE owner_id = ? AND card_date = ?`, key);
    }

    // The goal is set only when the card is made. Later saves keep it, so an old day keeps the goal it had.
    db.runSync(
      `INSERT INTO daily_cards (owner_id, card_date, mala_goal, rounds, wake_time, sleep_time, phone_waste_minutes, no_seva, edited_at, needs_sync)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
       ON CONFLICT (owner_id, card_date) DO UPDATE SET
         rounds = excluded.rounds, wake_time = excluded.wake_time, sleep_time = excluded.sleep_time,
         phone_waste_minutes = excluded.phone_waste_minutes, no_seva = excluded.no_seva, edited_at = excluded.edited_at, needs_sync = 1`,
      [...key, card.malaGoal, card.rounds, card.wakeTime, card.sleepTime, card.phoneWasteMinutes, Number(card.noSeva), editedAt],
    );

    card.reading.forEach((entry, index) =>
      db.runSync('INSERT INTO reading_entries (owner_id, card_date, position, minutes, book) VALUES (?, ?, ?, ?, ?)', [...key, index + 1, entry.minutes, entry.book]),
    );
    card.hearing.forEach((entry, index) =>
      db.runSync('INSERT INTO hearing_entries (owner_id, card_date, position, minutes, notes, link) VALUES (?, ?, ?, ?, ?, ?)', [...key, index + 1, entry.minutes, entry.notes, entry.link]),
    );
    card.seva.forEach((entry, index) =>
      db.runSync('INSERT INTO seva_entries (owner_id, card_date, position, description, minutes) VALUES (?, ?, ?, ?, ?)', [...key, index + 1, entry.description, entry.minutes]),
    );
  }

  return {
    owner,

    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    // A day that was never filled in comes back as an empty card. Nothing is stored until something is saved.
    getCard(date: string): Card {
      const card = cards.get(date) ?? readCard(date);
      cards.set(date, card);
      return card;
    },

    getAllRounds: () => (allRounds ??= readAllRounds()),

    getGoal: goalFor,

    // Changes only the given parts of one day. The card and its needs_sync mark are written together or not at all.
    updateCard(date: string, change: Partial<CardValues>) {
      db.withTransactionSync(() => {
        const before = readCard(date);
        const after = { ...before, ...change };
        const problem = checkCard(after, Object.keys(change) as (keyof CardValues)[]);
        if (problem) throw new ValueProblem(problem);
        if (JSON.stringify(after) !== JSON.stringify(before)) writeCard(after);
      });
      // Only this day is read again, so screens that show other days have nothing to do.
      cards.delete(date);
      const { rounds, malaGoal } = readCard(date);
      if (allRounds) allRounds = new Map(allRounds).set(date, { rounds, malaGoal });
      changed();
    },

    // A new goal counts from today's card on. Earlier days keep the goal they had (P12).
    setGoal(goal: number) {
      const problem = checkGoal(goal);
      if (problem) throw new ValueProblem(problem);
      const today = sadhanaDay(now());
      db.withTransactionSync(() => {
        // A goal that starts later can only come from a phone whose clock was once ahead. It would hide the goal chosen now, so it goes.
        db.runSync('DELETE FROM mala_goals WHERE owner_id = ? AND starts_on > ?', [owner, today]);
        db.runSync(
          `INSERT INTO mala_goals (owner_id, starts_on, goal, needs_sync) VALUES (?, ?, ?, 1)
           ON CONFLICT (owner_id, starts_on) DO UPDATE SET goal = excluded.goal, needs_sync = 1`,
          [owner, today, goal],
        );
        // The cards need no sync mark of their own: the server's set_mala_goal changes them there in the same way.
        db.runSync('UPDATE daily_cards SET mala_goal = ? WHERE owner_id = ? AND card_date >= ?', [goal, owner, today]);
      });
      cards.clear();
      allRounds = null;
      changed();
    },
  };
}

export type CardStore = ReturnType<typeof createCardStore>;
