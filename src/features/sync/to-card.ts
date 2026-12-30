// src/features/sync/to-card.ts
// Turns a card in the form of the server into the form that the screens use, for the own cards and for those of a devotee.
import type { Card } from '@/features/card/types';

import type { ServerCard } from './types';

export function toCard(card: ServerCard): Card {
  return {
    date: card.card_date,
    malaGoal: card.mala_goal,
    rounds: card.rounds,
    wakeTime: card.wake_time,
    sleepTime: card.sleep_time,
    phoneWasteMinutes: card.phone_waste_minutes,
    reading: card.reading,
    hearing: card.hearing,
    seva: card.seva,
    noSeva: card.no_seva,
  };
}
