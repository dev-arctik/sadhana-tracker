// src/features/sync/sync-store.ts
// The phone's side of sync: what still has to be sent, and how goals and cards from the server are taken in.
// An edit that has not been sent is never overwritten. Every step is one transaction, so closing the app in between does no harm.
import { createCardTable } from '@/features/card/card-table';
import type { Card } from '@/features/card/types';
import { sadhanaDay } from '@/lib/dates';
import type { Db } from '@/lib/db/types';

import type { Goal, SentCard, ServerCard } from './types';

function toCard(card: ServerCard): Card {
  return {
    date: card.card_date,
    malaGoal: card.mala_goal,
    rounds: card.rounds,
    wakeTime: card.wake_time,
    sleepTime: card.sleep_time,
    phoneWasteMinutes: card.phone_waste_minutes,
    reading: card.reading,
    hearing: card.hearing,
    seva: card.seva,
    noSeva: card.no_seva,
  };
}

const isSameDay = (one: Card, other: Card) => {
  const parts = ({ rounds, wakeTime, sleepTime, phoneWasteMinutes, reading, hearing, seva, noSeva }: Card) =>
    JSON.stringify([rounds, wakeTime, sleepTime, phoneWasteMinutes, reading.map((e) => [e.minutes, e.book]), hearing.map((e) => [e.minutes, e.notes, e.link]), seva.map((e) => [e.description, e.minutes]), noSeva]);
  return parts(one) === parts(other);
};

// The goal of a day by the server's card. A goal that the person has just chosen and that is not sent yet comes first, or the old one would show up again for a moment.
function goalOf(db: Db, owner: string, { card_date, mala_goal }: ServerCard): number {
  const own = db.getFirstSync<{ goal: number; needs_sync: number }>('SELECT goal, needs_sync FROM mala_goals WHERE owner_id = ? AND starts_on <= ? ORDER BY starts_on DESC LIMIT 1', [owner, card_date]);
  return own?.needs_sync ? own.goal : mala_goal;
}

// Takes in cards that the server has and remembers how far the phone has come. Returns whether anything looks different now.
// The caller starts the transaction, because the sign-in does this together with other things.
export function takeCards(db: Db, owner: string, cards: ServerCard[]): boolean {
  const table = createCardTable(db, owner);
  let changed = false;
  for (const sent of cards) {
    const card = { ...sent, mala_goal: goalOf(db, owner, sent) };
    const row = table.findRow(card.card_date);
    if (row?.needs_sync) {
      // Sending decides which edit wins. The goal of a card that the server has is always the server's.
      if (row.mala_goal === card.mala_goal) continue;
      db.runSync('UPDATE daily_cards SET mala_goal = ? WHERE owner_id = ? AND card_date = ?', [card.mala_goal, owner, card.card_date]);
    } else if (row?.edited_at === card.edited_at && row.mala_goal === card.mala_goal) continue;
    else table.write(toCard(card), { editedAt: card.edited_at, updatedAt: card.updated_at, needsSync: false, notice: row?.notice ?? null });
    changed = true;
  }
  if (cards.length > 0) db.runSync('UPDATE owners SET fetched_until = ? WHERE id = ?', [cards.at(-1)!.updated_at, owner]);
  return changed;
}

// Only a goal that is new, different or gone changes cards, and only those from its day until the next goal starts. The server does the same.
// The goal of a card from before the sign-in would otherwise be lost at the next fetch.
// The caller starts the transaction. Returns whether anything looks different now.
export function mergeGoals(db: Db, owner: string, goals: Goal[]): boolean {
  const table = createCardTable(db, owner);
  type Row = Goal & { needsSync: number };
  const known = new Map(db.getAllSync<Row>('SELECT starts_on AS startsOn, goal, needs_sync AS needsSync FROM mala_goals WHERE owner_id = ?', [owner]).map((row) => [row.startsOn, row]));
  const there = new Set(goals.map(({ startsOn }) => startsOn));
  const changed: string[] = [];
  for (const { startsOn, goal } of goals) {
    const row = known.get(startsOn);
    // The person has just chosen another goal for this day. It is sent next.
    if (row?.needsSync || row?.goal === goal) continue;
    db.runSync('INSERT OR REPLACE INTO mala_goals (owner_id, starts_on, goal, needs_sync) VALUES (?, ?, ?, 0)', [owner, startsOn, goal]);
    changed.push(startsOn);
  }
  for (const { startsOn, needsSync } of known.values()) {
    if (needsSync || there.has(startsOn)) continue;
    db.runSync('DELETE FROM mala_goals WHERE owner_id = ? AND starts_on = ?', [owner, startsOn]);
    changed.push(startsOn);
  }
  for (const day of changed) {
    db.runSync(
      `UPDATE daily_cards SET mala_goal = ? WHERE owner_id = ? AND card_date >= ?
       AND card_date < coalesce((SELECT min(starts_on) FROM mala_goals WHERE owner_id = ? AND starts_on > ?), '9999')`,
      [table.goalFor(day), owner, day, owner, day],
    );
  }
  // A card fetched before with a goal of its own may just have been changed wrongly. Only the server knows, so all cards are fetched again.
  if (changed.length > 0) db.runSync('UPDATE owners SET fetched_until = NULL WHERE id = ?', [owner]);
  return changed.length > 0;
}

// Goals and cards of days that have not come yet can only be from a time when the phone's date was wrong. They wait until their day.
const WAITS = 'owner_id = ? AND needs_sync = 1';

// refresh is called when the screens have to read again.
export function createSyncStore(db: Db, owner: string, refresh: () => void, now: () => Date = () => new Date()) {
  const table = createCardTable(db, owner);
  const today = () => sadhanaDay(now());

  // Runs all of it or nothing. The screens hear about it only when something changed for them.
  function take(work: () => boolean) {
    let changed = false;
    db.withTransactionSync(() => {
      changed = work();
    });
    if (changed) refresh();
  }

  const goalsToSend = () => db.getAllSync<Goal>(`SELECT starts_on AS startsOn, goal FROM mala_goals WHERE ${WAITS} AND starts_on <= ? ORDER BY starts_on`, [owner, today()]);

  // The oldest first, so a long absence is filled in from its beginning.
  const daysToSend = ({ refusedToo }: { refusedToo: boolean }) =>
    db
      .getAllSync<{ date: string }>(`SELECT card_date AS date FROM daily_cards WHERE ${WAITS} AND card_date <= ? AND (notice IS NOT 'refused' OR ?) ORDER BY card_date`, [owner, today(), Number(refusedToo)])
      .map(({ date }) => date);

  return {
    goalsToSend,
    daysToSend,

    // What a sync could send now. since is the time of the oldest edit that waits.
    unsent(): { ready: number; goals: number; since: string | null } {
      return db.getFirstSync<{ ready: number; goals: number; since: string | null }>(
        `SELECT count(*) AS ready, min(edited_at) AS since, (SELECT count(*) FROM mala_goals WHERE ${WAITS} AND starts_on <= ?) AS goals
         FROM daily_cards WHERE ${WAITS} AND notice IS NOT 'refused' AND card_date <= ?`,
        [owner, today(), owner, today()],
      )!;
    },

    // Everything that is only on this phone, also cards that the server refused and those whose day has not come. goal is the one chosen last, and ready counts what can be sent today.
    left(): { days: string[]; goal: number | null; ready: { cards: number; goals: number } } {
      const days = db.getAllSync<{ date: string }>(`SELECT card_date AS date FROM daily_cards WHERE ${WAITS} ORDER BY card_date`, [owner]).map(({ date }) => date);
      const goal = db.getFirstSync<{ goal: number }>(`SELECT goal FROM mala_goals WHERE ${WAITS} ORDER BY starts_on DESC LIMIT 1`, [owner])?.goal ?? null;
      return { days, goal, ready: { cards: daysToSend({ refusedToo: true }).length, goals: goalsToSend().length } };
    },

    // The latest day that the server did not take, so the person can be led to it.
    refusedDay: () => db.getFirstSync<{ date: string | null }>("SELECT max(card_date) AS date FROM daily_cards WHERE owner_id = ? AND needs_sync = 1 AND notice = 'refused'", [owner])!.date,

    // Read at the last moment, so the newest edit is sent. Null when there is nothing to send any more.
    cardToSend(date: string): SentCard | null {
      const row = table.findRow(date);
      if (!row?.needs_sync) return null;
      const { malaGoal, rounds, wakeTime, sleepTime, phoneWasteMinutes, reading, hearing, seva, noSeva } = table.read(date);
      const content = { rounds, wake_time: wakeTime, sleep_time: sleepTime, phone_waste_minutes: phoneWasteMinutes, no_seva: noSeva, reading, hearing, seva };
      return { date, editedAt: row.edited_at, content: malaGoal === table.goalFor(date) ? content : { ...content, mala_goal: malaGoal } };
    },

    // sent is the goal that the server has just stored. When the person changed it in the meantime, the new one still has to be sent.
    takeGoals(goals: Goal[], sent?: Goal) {
      take(() => {
        if (sent) db.runSync('UPDATE mala_goals SET needs_sync = 0 WHERE owner_id = ? AND starts_on = ? AND goal = ?', [owner, sent.startsOn, sent.goal]);
        return mergeGoals(db, owner, goals);
      });
    },

    // The server cannot store this goal, for example one from 1999. Trying again would never help, so the server's goals count.
    dropGoal({ startsOn, goal }: Goal, goals: Goal[]) {
      take(() => {
        db.runSync('UPDATE mala_goals SET needs_sync = 0 WHERE owner_id = ? AND starts_on = ? AND goal = ?', [owner, startsOn, goal]);
        return mergeGoals(db, owner, goals);
      });
    },

    // The server answers with the card it has now. That is the sent one, or a later edit from another phone.
    takeAnswer(sent: SentCard, answer: ServerCard) {
      take(() => {
        const card = { ...answer, mala_goal: goalOf(db, owner, answer) };
        const row = table.findRow(sent.date)!;
        if (row.edited_at !== sent.editedAt) {
          // Changed again while it was being sent, so it goes once more.
          db.runSync('UPDATE daily_cards SET mala_goal = ? WHERE owner_id = ? AND card_date = ?', [card.mala_goal, owner, sent.date]);
          return row.mala_goal !== card.mala_goal;
        }
        const [mine, stored] = [table.read(sent.date), toCard(card)];
        const isMine = isSameDay(mine, stored);
        table.write(stored, { editedAt: card.edited_at, updatedAt: card.updated_at, needsSync: false, notice: isMine ? null : 'replaced' });
        return !isMine || mine.malaGoal !== stored.malaGoal || row.notice !== null;
      });
    },

    refuse({ date, editedAt }: SentCard) {
      take(() => {
        db.runSync("UPDATE daily_cards SET notice = 'refused' WHERE owner_id = ? AND card_date = ? AND edited_at = ?", [owner, date, editedAt]);
        return true;
      });
    },

    // The time zone that the server was told last.
    timeZone: () => db.getFirstSync<{ zone: string | null }>('SELECT time_zone AS zone FROM owners WHERE id = ?', [owner])?.zone ?? null,

    keepTimeZone: (zone: string) => void db.runSync('UPDATE owners SET time_zone = ? WHERE id = ?', [zone, owner]),

    fetchedUntil: () => db.getFirstSync<{ until: string | null }>('SELECT fetched_until AS until FROM owners WHERE id = ?', [owner])?.until ?? null,

    takeCards: (cards: ServerCard[]) => take(() => takeCards(db, owner, cards)),
  };
}

export type SyncStore = ReturnType<typeof createSyncStore>;
