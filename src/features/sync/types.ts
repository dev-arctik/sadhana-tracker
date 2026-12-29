// src/features/sync/types.ts
// The shapes that travel between the phone and the server. The names are those of the database, because Supabase passes them on as they are.
import type { Hearing, Reading, Seva } from '@/features/card/types';

export type { Goal } from '@/features/account/types';

export type CardContent = {
  rounds: number | null;
  wake_time: string | null;
  sleep_time: string | null;
  phone_waste_minutes: number | null;
  no_seva: boolean;
  reading: Reading[];
  hearing: Hearing[];
  seva: Seva[];
};

// One card as the server has it. updated_at is only ever given back to the server, so it stays the text it came as.
export type ServerCard = CardContent & { card_date: string; mala_goal: number; edited_at: string; updated_at: string };

// One card on its way to the server. The goal comes along only when it is not the goal of that day.
export type SentCard = { date: string; editedAt: string; content: CardContent & { mala_goal?: number } };
