// src/features/card/use-card.ts
// Connects the screens to the cards on the phone: read a day, read the goal, and save with a message when it fails.
import { useSyncExternalStore } from 'react';

import { ValueProblem } from './limits';
import { cardStore } from './stores';
import { total } from './summary';
import type { CardValues } from './types';

export const useCard = (date: string) => useSyncExternalStore(cardStore.subscribe, () => cardStore.getCard(date));

export const useAllRounds = () => useSyncExternalStore(cardStore.subscribe, cardStore.getAllRounds);

// The reading time of several days together. Null when none of them has any.
export const useReadingMinutes = (days: string[]) => useSyncExternalStore(cardStore.subscribe, () => total(days.flatMap((day) => cardStore.getCard(day).reading)));

export const useGoal = (date: string) => useSyncExternalStore(cardStore.subscribe, () => cardStore.getGoal(date));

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

export const useNotice = (date: string) => useSyncExternalStore(cardStore.subscribe, () => cardStore.getNotice(date));

export const closeNotice = (date: string) => cardStore.closeNotice(date);

export const saveCard = (date: string, change: Partial<CardValues>) => attempt(() => cardStore.updateCard(date, change));

export const saveGoal = (goal: number) => attempt(() => cardStore.setGoal(goal));

// Reads the stored number again for each touch, so quick touches in a row are all counted.
export function stepRounds(date: string, step: 1 | -1): string | null {
  const { rounds } = cardStore.getCard(date);
  // Minus on an empty card records 0, which means "did none".
  return saveCard(date, { rounds: Math.max(0, (rounds ?? 0) + step) });
}
