// src/features/card/use-card.ts
// Connects the screens to the cards on the phone: read a day, read the goal, and save with a message when it fails.
import { useSyncExternalStore } from 'react';

import { ValueProblem } from './limits';
import { cardStore as store } from './stores';
import { total } from './summary';
import type { CardValues } from './types';

export const useCard = (date: string) => useSyncExternalStore(store.subscribe, () => store.getCard(date));

export const useAllRounds = () => useSyncExternalStore(store.subscribe, store.getAllRounds);

// The reading time of several days together. Null when none of them has any.
export const useReadingMinutes = (days: string[]) => useSyncExternalStore(store.subscribe, () => total(days.flatMap((day) => store.getCard(day).reading)));

export const useGoal = (date: string) => useSyncExternalStore(store.subscribe, () => store.getGoal(date));

// Returns the message to show, or null when it was saved.
function attempt(save: () => void): string | null {
  try {
    save();
    return null;
  } catch (error) {
    if (error instanceof ValueProblem) return error.message;
    console.error(error);
    return 'This could not be saved on your phone. Please try again.';
  }
}

export const saveCard = (date: string, change: Partial<CardValues>) => attempt(() => store.updateCard(date, change));

export const saveGoal = (goal: number) => attempt(() => store.setGoal(goal));

// Reads the stored number again for each touch, so quick touches in a row are all counted.
export function stepRounds(date: string, step: 1 | -1): string | null {
  const { rounds } = store.getCard(date);
  // Minus on an empty card records 0, which means "did none".
  return saveCard(date, { rounds: Math.max(0, (rounds ?? 0) + step) });
}
