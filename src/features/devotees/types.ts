// src/features/devotees/types.ts
// What a mentor or counsellor knows about one of their devotees in the list. It stays in memory and is never written to the phone.
import type { DayRounds } from '@/features/card/types';

export type Devotee = {
  id: string;
  // The day it is where the devotee is.
  today: string;
  // The last day with anything filled in. Null when there never was one.
  lastCard: string | null;
  streak: number;
  // The rounds of the last days, by day.
  rounds: Readonly<Record<string, DayRounds>>;
};
