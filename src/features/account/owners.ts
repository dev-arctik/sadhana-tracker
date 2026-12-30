// src/features/account/owners.ts
// Decides whose cards are shown. The phone keeps one separate set of cards, goals and drafts for each account that was used on it.
// Cards made before anyone signed in belong to nobody yet. They go to the first account that finishes signing in.
// After a sign-out only what was not sent stays, without a profile. It is hidden until the same account signs in again.
import { DEFAULT_GOAL } from '@/features/card/limits';
import { mergeGoals, takeCards } from '@/features/sync/sync-store';
import type { ServerCard } from '@/features/sync/types';
import { sadhanaDay } from '@/lib/dates';
import type { Db } from '@/lib/db/types';

import { fittingGoals } from './limits';
import type { Goal, Profile, StartAnswers } from './types';

export function createOwners(db: Db, now: () => Date = () => new Date()) {
  const nobodys = () => db.getFirstSync<{ id: string }>('SELECT id FROM owners WHERE account_id IS NULL ORDER BY rowid LIMIT 1', [])?.id ?? null;

  const ofAccount = (account: string) => db.getFirstSync<{ id: string }>('SELECT id FROM owners WHERE account_id = ?', [account])?.id ?? null;

  function create(account: string | null): string {
    db.runSync('INSERT INTO owners (id, account_id) VALUES (lower(hex(randomblob(16))), ?)', [account]);
    return db.getFirstSync<{ id: string }>('SELECT id FROM owners WHERE rowid = last_insert_rowid()', [])!.id;
  }

  const goalsOf = (owner: string) => db.getAllSync<Goal>('SELECT starts_on AS startsOn, goal FROM mala_goals WHERE owner_id = ? ORDER BY starts_on', [owner]);

  return {
    // For an app without a server: one set of cards that belongs to no account. The first start makes it, with the default goal.
    local(): string {
      const known = nobodys();
      if (known) return known;
      let owner = '';
      db.withTransactionSync(() => {
        owner = create(null);
        db.runSync('INSERT INTO mala_goals (owner_id, starts_on, goal) VALUES (?, ?, ?)', [owner, sadhanaDay(now()), DEFAULT_GOAL]);
      });
      return owner;
    },

    // The set of an account that has finished the start on this phone.
    find(account: string): { owner: string; profile: Profile } | null {
      const row = db.getFirstSync<Profile & { owner: string }>(
        `SELECT owners.id AS owner, display_name AS name, temple_or_city AS templeOrCity, role
         FROM owners JOIN profiles ON profiles.owner_id = owners.id WHERE account_id = ?`,
        [account],
      );
      if (!row) return null;
      const { owner, ...profile } = row;
      return { owner, profile };
    },

    // The profile as the server has it now, for example after it was changed on another phone. Only for a set that is known here.
    keepProfile(account: string, { name, templeOrCity, role }: Profile) {
      db.runSync('UPDATE profiles SET display_name = ?, temple_or_city = ?, role = ? WHERE owner_id = (SELECT id FROM owners WHERE account_id = ?)', [name, templeOrCity, role, account]);
    },

    // What this account would take over: cards and goals made on this phone before anyone signed in.
    waiting(account: string): { cards: number; goals: Goal[] } {
      const owner = ofAccount(account) ?? nobodys();
      if (!owner) return { cards: 0, goals: [] };
      return { cards: db.getFirstSync<{ count: number }>('SELECT count(*) AS count FROM daily_cards WHERE owner_id = ?', [owner])!.count, goals: fittingGoals(goalsOf(owner), sadhanaDay(now())) };
    },

    // Gives the account its set: the one it had, or the one that belongs to nobody, or a new one.
    // The goals of a set from before the sign-in become the given ones, which the server has. An older goal of this phone must not replace them later, and cards keep the goal they were made with.
    // The set of this account may still have a goal and cards that wait to be sent. They stay and go first, as in every sync.
    // The cards that the server has come in at the same moment. An empty day on a new phone could otherwise be filled in and replace the full card.
    claim(account: string, { name, templeOrCity, role }: Profile, goals: Goal[], cards: ServerCard[] = []): string {
      let owner = '';
      db.withTransactionSync(() => {
        const own = ofAccount(account);
        owner = own ?? nobodys() ?? create(account);
        db.runSync('UPDATE owners SET account_id = ? WHERE id = ?', [account, owner]);
        db.runSync('INSERT OR REPLACE INTO profiles (owner_id, display_name, temple_or_city, role) VALUES (?, ?, ?, ?)', [owner, name, templeOrCity, role]);
        if (own) mergeGoals(db, owner, goals);
        else {
          db.runSync('DELETE FROM mala_goals WHERE owner_id = ?', [owner]);
          for (const { startsOn, goal } of goals) {
            db.runSync('INSERT INTO mala_goals (owner_id, starts_on, goal, needs_sync) VALUES (?, ?, ?, 0)', [owner, startsOn, goal]);
          }
        }
        takeCards(db, owner, cards);
        db.runSync('DELETE FROM start_answers WHERE account_id = ?', [account]);
      });
      return owner;
    },

    // Takes the cards that the server has off the phone. What was never sent or saved stays for the next sign-in of this account, with the goals it is judged by.
    // Without its profile the set is no longer known, so that sign-in fetches everything first. A day that was taken off would otherwise look empty and could be filled in again.
    leave(account: string) {
      const owner = ofAccount(account);
      if (!owner) return;
      db.withTransactionSync(() => {
        db.runSync('DELETE FROM profiles WHERE owner_id = ?', [owner]);
        db.runSync('DELETE FROM daily_cards WHERE owner_id = ? AND needs_sync = 0', [owner]);
        db.runSync('UPDATE owners SET time_zone = NULL WHERE id = ?', [owner]);
        db.runSync(
          `DELETE FROM owners WHERE id = ? AND NOT EXISTS (SELECT 1 FROM daily_cards WHERE owner_id = owners.id)
           AND NOT EXISTS (SELECT 1 FROM mala_goals WHERE owner_id = owners.id AND needs_sync = 1) AND NOT EXISTS (SELECT 1 FROM drafts WHERE owner_id = owners.id)`,
          [owner],
        );
      });
    },

    // Takes everything of an account off the phone, also what was never sent. Only for an account that the server has deleted.
    // Cards, goals, open forms and the profile go with their owner. The other tables name the account itself.
    forget(account: string) {
      db.withTransactionSync(() => {
        db.runSync('DELETE FROM owners WHERE account_id = ?', [account]);
        for (const table of ['start_answers', 'closed_notices', 'reminders']) db.runSync(`DELETE FROM ${table} WHERE account_id = ?`, [account]);
      });
    },

    readAnswers(account: string): StartAnswers | null {
      const row = db.getFirstSync<{ content: string }>('SELECT content FROM start_answers WHERE account_id = ?', [account]);
      return row ? JSON.parse(row.content) : null;
    },

    keepAnswers(account: string, answers: StartAnswers) {
      db.runSync('INSERT OR REPLACE INTO start_answers (account_id, content) VALUES (?, ?)', [account, JSON.stringify(answers)]);
    },
  };
}

export type Owners = ReturnType<typeof createOwners>;
