// src/features/reminder/reminder-table.ts
// The reminder of one account on this phone. It outlives a sign-out, so it comes back with the same account.
import type { Db } from '@/lib/db/types';

export type ReminderRow = { since: string; time: string | null; isOfferClosed: boolean };

export function createReminderTable(db: Db, account: string) {
  return {
    // The first time, today becomes the day that the account was opened here.
    open(today: string): ReminderRow {
      db.runSync('INSERT OR IGNORE INTO reminders (account_id, since) VALUES (?, ?)', [account, today]);
      const { since, time, closed } = db.getFirstSync<{ since: string; time: string | null; closed: number }>('SELECT since, time, offer_closed AS closed FROM reminders WHERE account_id = ?', [account])!;
      return { since, time, isOfferClosed: closed === 1 };
    },

    // Whoever has used the reminder, or does not want it, is not asked again.
    keep: (time: string | null) => void db.runSync('UPDATE reminders SET time = ?, offer_closed = 1 WHERE account_id = ?', [time, account]),
  };
}

export type ReminderTable = ReturnType<typeof createReminderTable>;
