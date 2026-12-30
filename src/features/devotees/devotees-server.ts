// src/features/devotees/devotees-server.ts
// What the app asks the server about the devotees that I guide: the list with the last days, and the full cards of one of them. It can only read.
import type { SupabaseClient } from '@supabase/supabase-js';

import type { Card } from '@/features/card/types';
import { answerOf } from '@/features/people/problems';
import { toCard } from '@/features/sync/to-card';
import type { ServerCard } from '@/features/sync/types';

import type { Devotee } from './types';

type DevoteeRow = { devotee_id: string; today: string; last_card: string | null; mala_streak: number; days: Pick<ServerCard, 'card_date' | 'rounds' | 'mala_goal'>[] };

export function createDevoteesServer(client: SupabaseClient) {
  return {
    async list(): Promise<Devotee[]> {
      const rows: DevoteeRow[] = answerOf(await client.rpc('my_devotees'));
      return rows.map(({ devotee_id, today, last_card, mala_streak, days }) => ({
        id: devotee_id,
        today,
        lastCard: last_card,
        streak: mala_streak,
        rounds: Object.fromEntries(days.map(({ card_date, rounds, mala_goal }) => [card_date, { rounds, malaGoal: mala_goal }])),
      }));
    },

    // Null when the link has ended.
    async cards(person: string, from: string, to: string): Promise<Card[] | null> {
      const cards: ServerCard[] | null = answerOf(await client.rpc('cards_of', { p_person: person, p_from: from, p_to: to }));
      return cards && cards.map(toCard);
    },
  };
}

export type DevoteesServer = ReturnType<typeof createDevoteesServer>;
