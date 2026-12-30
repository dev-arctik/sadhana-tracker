// src/features/reminder/words.ts
// What the app says about the evening reminder. It never speaks of the streak and never blames.
import { sayTime } from '@/features/card/times';
import { weekday } from '@/lib/dates';

import type { ReminderState } from './reminders';

export const sayReminder = (day: string) => ({ title: `Your card for ${weekday(day)}`, body: 'Fill it in when you have a minute. Tomorrow is fine too.' });

// The second line of the row in Settings.
export function sayReminderRow(reminder: ReminderState, is24: boolean): string {
  if (!reminder?.time) return 'Off';
  // Before the phone has answered nothing is known that speaks against it.
  if (reminder.permission !== null && reminder.permission !== 'granted') return 'Off, notifications are not allowed on this phone';
  return `${sayTime(reminder.time, is24)}, only if the card is empty`;
}
