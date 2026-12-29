// src/features/account/limits.ts
// The limits of a person's name and temple or city, the same as in the server's table "profiles", with a plain message for each.
// Each check returns the message to show, or null when the value is fine.
import { letters } from '@/lib/letters';
import { tidy, visibleLetters } from '@/lib/tidy';

import type { Goal } from './types';

export const LIMITS = { nameMin: 2, name: 60, templeOrCity: 60 };

export function checkName(name: string): string | null {
  const count = letters(tidy(name));
  const seen = visibleLetters(name);
  if (seen === 0) return 'Write your name.';
  if (seen < LIMITS.nameMin) return `Your name needs at least ${LIMITS.nameMin} letters.`;
  return count > LIMITS.name ? `Your name can have up to ${LIMITS.name} letters. Now it has ${count}.` : null;
}

export function checkTempleOrCity(text: string): string | null {
  const count = letters(tidy(text));
  return count > LIMITS.templeOrCity ? `The temple or city can have up to ${LIMITS.templeOrCity} letters. Now it has ${count}.` : null;
}

// The first day the server knows. Its limit for the date of a goal is the same.
const FIRST_DAY = '2000-01-01';

// The goals as the server can store them. A phone whose date was once wrong has goals that start in the future or long ago, and they would block the start for good.
export function fittingGoals(goals: Goal[], today: string): Goal[] {
  const begun = goals.filter(({ startsOn }) => startsOn <= today);
  // Days before the first goal use the first one, so when none has begun it is the goal of today.
  if (begun.length === 0) return goals.slice(0, 1).map(({ goal }) => ({ startsOn: today, goal }));
  // Of several goals from long ago the latest one stays.
  const byDay = new Map(begun.map(({ startsOn, goal }) => [startsOn < FIRST_DAY ? FIRST_DAY : startsOn, goal]));
  return [...byDay].map(([startsOn, goal]) => ({ startsOn, goal }));
}
