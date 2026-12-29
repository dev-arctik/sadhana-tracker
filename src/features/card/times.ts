// src/features/card/times.ts
// Rules for wake and sleep times, stored as plain clock times like "21:45".
// A sleep time of 12:00 noon or later is the evening before the card date, an earlier one is the card date itself (P11). Never change this once real cards exist.
const DAY = 24 * 60;
const NOON = 12 * 60;

export const toTime = (hours: number, minutes: number) => `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;

function fromTime(time: string): { hours: number; minutes: number } {
  const [hours, minutes] = time.split(':').map(Number);
  return { hours, minutes };
}

const inMinutes = (time: string) => fromTime(time).hours * 60 + fromTime(time).minutes;

export const isEveningBefore = (sleepTime: string) => inMinutes(sleepTime) >= NOON;

// Zero or less means the two times cannot both be right, for example am was chosen in place of pm.
export function minutesSlept(sleepTime: string, wakeTime: string): number {
  return inMinutes(wakeTime) - inMinutes(sleepTime) + (isEveningBefore(sleepTime) ? DAY : 0);
}

// "21:45" becomes "9:45 pm", or stays "21:45" on a phone that is set to 24 hours.
export function sayTime(time: string, is24: boolean): string {
  const { hour, minute, half } = splitTime(time, is24);
  return half === null ? `${hour}:${minute}` : `${hour}:${minute} ${half}`;
}

export type Half = 'am' | 'pm';

// Turns what a person typed, such as 9, 45 and pm, into "21:45". Without am or pm the hour counts to 24. Null means it is not a time.
export function readTime(hour: string, minute: string, half: Half | null): string | null {
  if (!/^\d{1,2}$/.test(hour) || !/^\d{1,2}$/.test(minute)) return null;
  const hours = Number(hour);
  const minutes = Number(minute);
  if (minutes > 59) return null;
  if (half === null) return hours > 23 ? null : toTime(hours, minutes);
  if (hours < 1 || hours > 12) return null;
  return toTime((hours % 12) + (half === 'pm' ? 12 : 0), minutes);
}

// The other way round: the three parts to show in the window for "21:45".
export function splitTime(time: string, is24: boolean): { hour: string; minute: string; half: Half | null } {
  const { hours, minutes } = fromTime(time);
  if (is24) return { hour: String(hours).padStart(2, '0'), minute: String(minutes).padStart(2, '0'), half: null };
  return { hour: String(hours % 12 || 12), minute: String(minutes).padStart(2, '0'), half: hours < 12 ? 'am' : 'pm' };
}
