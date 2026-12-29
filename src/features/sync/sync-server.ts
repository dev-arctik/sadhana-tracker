// src/features/sync/sync-server.ts
// The server's side of sync: fetches and sends goals and cards. Each failure is sorted by what can be done about it.
// Every call names the account whose cards are open. The server refuses it when somebody else is signed in by then.
import type { SupabaseClient } from '@supabase/supabase-js';

import type { Goal, SentCard, ServerCard } from './types';

// offline: no answer. later: the server has a problem of its own. wrongDate: the phone's date is ahead. refused: these values will never be taken.
export type Trouble = 'offline' | 'later' | 'wrongDate' | 'refused';

export class SyncProblem extends Error {
  constructor(readonly trouble: Trouble) {
    super(trouble);
  }
}

type Result = { status: number; error: { code?: string; message: string } | null };
type GoalRow = { starts_on: string; goal: number };

// These say that the values themselves are wrong. Anything else, such as a server that is being repaired, may pass.
const VALUES_ARE_WRONG = [400, 409, 413, 422];

function sort({ status, error }: Result): SyncProblem {
  // Supabase answers a lost connection with status 0.
  if (status === 0) return new SyncProblem('offline');
  if (error?.message === 'date_in_future') return new SyncProblem('wrongDate');
  console.error(error);
  const aboutThePerson = ['wrong_account', 'no_profile'].includes(error?.message ?? '');
  return new SyncProblem(VALUES_ARE_WRONG.includes(status) && !aboutThePerson ? 'refused' : 'later');
}

const toGoals = (rows: GoalRow[]): Goal[] => rows.map(({ starts_on, goal }) => ({ startsOn: starts_on, goal }));

export function createSyncServer(client: SupabaseClient) {
  async function call<Answer>(name: string, values: Record<string, unknown>): Promise<Answer> {
    const result = await client.rpc(name, values);
    if (result.error) throw sort(result);
    return result.data as Answer;
  }

  const cardsAfter = (account: string, since: string | null, after: string | null) => call<ServerCard[]>('my_cards', { p_owner: account, p_since: since, p_after: after });

  return {
    // Goals that are missing here are removed from the phone, so it is all of them or an error. The server cuts long lists off without a word, and only the count shows it.
    async goals(account: string): Promise<Goal[]> {
      const goals: GoalRow[] = [];
      for (;;) {
        const result = await client.from('mala_goals').select('starts_on, goal', { count: 'exact' }).eq('owner_id', account).order('starts_on').range(goals.length, goals.length + 999);
        if (result.error) throw sort(result);
        // Everybody has a goal. An empty answer means that nobody is signed in any more.
        if (result.data.length === 0) throw new SyncProblem('later');
        goals.push(...result.data);
        if (goals.length >= (result.count ?? Infinity)) return toGoals(goals);
      }
    },

    // The server needs it to know when the day of this person begins, for example for the streak that others see.
    async sendTimeZone(account: string, timeZone: string): Promise<void> {
      const result = await client.from('profiles').update({ time_zone: timeZone }).eq('id', account).select('id');
      if (result.error) throw sort(result);
      // Nothing was changed, so somebody else is signed in by now.
      if (result.data.length === 0) throw new SyncProblem('later');
    },

    // Gives back all goals as they are afterwards.
    sendGoal: async (account: string, { startsOn, goal }: Goal) => toGoals(await call<GoalRow[]>('set_mala_goal', { p_owner: account, p_goal: goal, p_starts_on: startsOn })),

    sendCard: (account: string, { date, editedAt, content }: SentCard) => call<ServerCard>('save_card', { p_owner: account, p_date: date, p_edited_at: editedAt, p_card: content }),

    // All cards that changed since then, in parts. Without a time it is every card.
    async *cards(account: string, since: string | null): AsyncGenerator<ServerCard[]> {
      let part = await cardsAfter(account, since, null);
      while (part.length > 0) {
        yield part;
        const { updated_at, card_date } = part.at(-1)!;
        part = await cardsAfter(account, updated_at, card_date);
      }
    },
  };
}

export type SyncServer = ReturnType<typeof createSyncServer>;
