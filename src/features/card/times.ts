// src/features/card/times.ts
// Rules for wake and sleep times, stored as plain clock times like "21:45".
// A sleep time of 12:00 noon or later is the evening before the card date, an earlier one is the card date itself (P11). Never change this once real cards exist.
const DAY = 24 * 60;
const NOON = 12 * 60;

export const toTime = (hours: number, minutes: number) => `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;

export function fromTime(time: string): { hours: number; minutes: number } {
  const [hours, minutes] = time.split(':').map(Number);
  return { hours, minutes };
}

const inMinutes = (time: string) => fromTime(time).hours * 60 + fromTime(time).minutes;

export const isEveningBefore = (sleepTime: string) => inMinutes(sleepTime) >= NOON;

// Zero or less means the two times cannot both be right, for example am was chosen in place of pm.
export function minutesSlept(sleepTime: string, wakeTime: string): number {
  return inMinutes(wakeTime) - inMinutes(sleepTime) + (isEveningBefore(sleepTime) ? DAY : 0);
}

// "21:45" becomes "9:45 pm".
export function sayTime(time: string): string {
  const { hours, minutes } = fromTime(time);
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${hours < 12 ? 'am' : 'pm'}`;
}
