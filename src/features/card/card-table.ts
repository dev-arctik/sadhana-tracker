// src/features/card/card-table.ts
// Reads and writes the rows of one person's cards in the phone's database. Saving a card and exchanging it with the server both go through here.
// Nothing here starts a transaction or tells a screen: that is up to the caller.
import type { Db } from '@/lib/db/types';

import { DEFAULT_GOAL } from './limits';
import type { Card, Hearing, Reading, Seva } from './types';

export type CardRow = {
  mala_goal: number;
  rounds: number | null;
  wake_time: string | null;
  sleep_time: string | null;
  phone_waste_minutes: number | null;
  no_seva: number;
  edited_at: string;
  needs_sync: number;
  notice: Notice | null;
};

// What the person should know about a day. refused: the server did not take the card. replaced: a later edit from another phone took its place.
export type Notice = 'refused' | 'replaced';

type Stamp = { editedAt: string; updatedAt: string | null; needsSync: boolean; notice: Notice | null };

export function createCardTable(db: Db, owner: string) {
  // The latest goal that started on or before that day. Days before the first goal use the first one. The server's save_card uses the same rule.
  function goalFor(date: string): number {
    const row = db.getFirstSync<{ goal: number }>(
      'SELECT goal FROM mala_goals WHERE owner_id = ? ORDER BY starts_on <= ? DESC, abs(julianday(starts_on) - julianday(?)) LIMIT 1',
      [owner, date, date],
    );
    return row?.goal ?? DEFAULT_GOAL;
  }

  const findRow = (date: string) =>
    db.getFirstSync<CardRow>(
      'SELECT mala_goal, rounds, wake_time, sleep_time, phone_waste_minutes, no_seva, edited_at, needs_sync, notice FROM daily_cards WHERE owner_id = ? AND card_date = ?',
      [owner, date],
    );

  return {
    goalFor,
    findRow,

    read(date: string): Card {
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
    },

    // Replaces the whole card, its goal included.
    write(card: Card, { editedAt, updatedAt, needsSync, notice }: Stamp) {
      const key = [owner, card.date];

      // The old entries go first, because the database refuses "no seva" while there still are seva entries.
      for (const table of ['reading_entries', 'hearing_entries', 'seva_entries']) {
        db.runSync(`DELETE FROM ${table} WHERE owner_id = ? AND card_date = ?`, key);
      }

      db.runSync(
        `INSERT INTO daily_cards (owner_id, card_date, mala_goal, rounds, wake_time, sleep_time, phone_waste_minutes, no_seva, edited_at, updated_at, needs_sync, notice)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (owner_id, card_date) DO UPDATE SET
           mala_goal = excluded.mala_goal, rounds = excluded.rounds, wake_time = excluded.wake_time, sleep_time = excluded.sleep_time,
           phone_waste_minutes = excluded.phone_waste_minutes, no_seva = excluded.no_seva, edited_at = excluded.edited_at,
           updated_at = coalesce(excluded.updated_at, updated_at), needs_sync = excluded.needs_sync, notice = excluded.notice`,
        [...key, card.malaGoal, card.rounds, card.wakeTime, card.sleepTime, card.phoneWasteMinutes, Number(card.noSeva), editedAt, updatedAt, Number(needsSync), notice],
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
    },
  };
}
