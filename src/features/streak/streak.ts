// src/features/streak/streak.ts
// The mala streak and the numbers of a month, as plain functions. Nothing here is ever stored, so a corrected day counts at once.
// The server calculates the streak too (private.mala_streak). Both must pass every case in shared/streak-cases.json.
import { goalMet } from '@/features/card/summary';
import type { AllRounds } from '@/features/card/types';
import { addDays, monthDays } from '@/lib/dates';

// Days in a row on which the goal of that day was met, ending today or yesterday, so an unfinished today does not break it.
// It walks back from today and stops at the first missed day, so it never looks at more days than the streak is long.
export function malaStreak(all: AllRounds, today: string): number {
  const met = (day: string) => {
    const rounds = all.get(day);
    return rounds !== undefined && goalMet(rounds);
  };

  let day = met(today) ? today : addDays(today, -1);
  let streak = 0;
  while (met(day)) {
    streak++;
    day = addDays(day, -1);
  }
  return streak;
}

// 0 says "yet", so a new or a broken streak sounds like a beginning and not like a loss.
export const sayStreak = (streak: number) => (streak === 0 ? 'No streak yet' : `${streak}-day streak`);

// counted leaves out the days before the person's first filled day, and today as long as its goal is not met. rounds is null when nothing was filled in.
export function monthNumbers(all: AllRounds, month: string, today: string): { met: number; counted: number; rounds: number | null } {
  let first: string | null = null;
  for (const [day, { rounds }] of all) if (rounds !== null && (first === null || day < first)) first = day;

  let met = 0;
  let counted = 0;
  let sum: number | null = null;
  for (const day of monthDays(month)) {
    if (first === null || day < first || day > today) continue;
    const rounds = all.get(day);
    const isMet = rounds !== undefined && goalMet(rounds);
    if (isMet) met++;
    if (isMet || day < today) counted++;
    if (rounds && rounds.rounds !== null) sum = (sum ?? 0) + rounds.rounds;
  }
  return { met, counted, rounds: sum };
}
