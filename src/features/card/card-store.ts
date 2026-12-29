// src/features/card/card-store.ts
// Reads and writes daily cards and goals in the phone's database, and tells the screens when something changed.
// Everything is saved here first and marked needs_sync. Sending it to the server is the work of features/sync.
import { sadhanaDay } from '@/lib/dates';
import type { Db } from '@/lib/db/types';

import { createCardTable, type Notice } from './card-table';
import { checkCard, checkGoal, ValueProblem } from './limits';
import type { AllRounds, Card, CardValues, DayRounds } from './types';

// A store belongs to one owner for good, so nothing can end up in the cards of another account.
export function createCardStore(db: Db, owner: string, now: () => Date = () => new Date()) {
  const table = createCardTable(db, owner);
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

  function writeCard(card: Card) {
    const lastEdit = table.findRow(card.date)?.edited_at;
    // Always later than the last known edit, so a phone with a slow clock can still correct a card.
    const editedAt = new Date(Math.max(now().getTime(), lastEdit ? Date.parse(lastEdit) + 1 : 0)).toISOString();
    table.write(card, { editedAt, updatedAt: null, needsSync: true, notice: null });
  }

  // The cards or goals were changed past this store, by what came from the server.
  function refresh() {
    cards.clear();
    allRounds = null;
    changed();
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
      const card = cards.get(date) ?? table.read(date);
      cards.set(date, card);
      return card;
    },

    getAllRounds: () => (allRounds ??= readAllRounds()),

    getGoal: table.goalFor,

    getNotice: (date: string): Notice | null => table.findRow(date)?.notice ?? null,

    // The person has read it. What was refused stays marked, because the card is still not on the server.
    closeNotice(date: string) {
      db.runSync("UPDATE daily_cards SET notice = NULL WHERE owner_id = ? AND card_date = ? AND notice = 'replaced'", [owner, date]);
      changed();
    },

    refresh,

    // Changes only the given parts of one day. The card and its needs_sync mark are written together or not at all.
    updateCard(date: string, change: Partial<CardValues>) {
      db.withTransactionSync(() => {
        const before = table.read(date);
        const after = { ...before, ...change };
        const problem = checkCard(after, Object.keys(change) as (keyof CardValues)[]);
        if (problem) throw new ValueProblem(problem);
        if (JSON.stringify(after) !== JSON.stringify(before)) writeCard(after);
      });
      // Only this day is read again, so screens that show other days have nothing to do.
      cards.delete(date);
      const { rounds, malaGoal } = table.read(date);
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
      refresh();
    },
  };
}

export type CardStore = ReturnType<typeof createCardStore>;
