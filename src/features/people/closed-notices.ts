// src/features/people/closed-notices.ts
// Remembers on the phone which quiet lines an account has removed, and that it does not want the offer to find a guide any more.
// Only the random number of a link is kept, never a name. It outlives a sign-out, or everything would come back at the next sign-in.
import type { Db } from '@/lib/db/types';

export function createClosedNotices(db: Db, account: string) {
  return {
    all: (): ReadonlySet<string> => new Set(db.getAllSync<{ notice: string }>('SELECT notice FROM closed_notices WHERE account_id = ?', [account]).map(({ notice }) => notice)),
    add: (notice: string) => void db.runSync('INSERT OR IGNORE INTO closed_notices (account_id, notice) VALUES (?, ?)', [account, notice]),
  };
}

export type ClosedNotices = ReturnType<typeof createClosedNotices>;
