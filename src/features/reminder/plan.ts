// src/features/reminder/plan.ts
// Which reminders the phone should have planned. A repeating one could not know whether the card is empty, so there is one for each of the next days, planned again after every change (T12).
import { addDays, fromDay, sadhanaDay, toDay } from '@/lib/dates';

export type Planned = { day: string; at: Date };

const DAYS_AHEAD = 7;

// day is the sadhana day that the reminder is about: at 1 am it is still the day before.
export function planReminders(now: Date, time: string, isFilled: (day: string) => boolean): Planned[] {
  const [hours, minutes] = time.split(':').map(Number);
  const today = toDay(now);
  return Array.from({ length: DAYS_AHEAD + 1 }, (_, ahead) => {
    const at = fromDay(addDays(today, ahead));
    at.setHours(hours, minutes, 0, 0);
    return { day: sadhanaDay(at), at };
  })
    .filter(({ at }) => at > now)
    .slice(0, DAYS_AHEAD)
    .filter(({ day }) => !isFilled(day));
}
