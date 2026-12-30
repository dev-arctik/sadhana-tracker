// src/features/card/summary.ts
// Turns the values of a card into the short lines shown on the Today and past day screens.
import { sayTime } from './times';
import type { CardValues, DayRounds, Draft, Hearing, Reading, Seva } from './types';

export function sayMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

const join = (parts: (string | null)[]) => parts.filter(Boolean).join(', ') || null;

export const total = (entries: { minutes: number | null }[]) => {
  const known = entries.flatMap(({ minutes }) => minutes ?? []);
  return known.length === 0 ? null : known.reduce((sum, minutes) => sum + minutes, 0);
};

export function sayReading(entries: Draft<Reading>[]): string | null {
  const minutes = total(entries);
  const books = [...new Set(entries.flatMap(({ book }) => book ?? []))];
  if (minutes === 0 && books.length === 0) return 'None';
  return join([minutes === null ? null : sayMinutes(minutes), books.length > 1 ? `${books.length} books` : (books[0] ?? null)]);
}

export function sayHearing(entries: Draft<Hearing>[]): string | null {
  const minutes = total(entries);
  const notes = entries.some((entry) => entry.notes);
  const link = entries.some((entry) => entry.link);
  if (minutes === 0 && !notes && !link) return 'None';
  const extra = notes && link ? 'with notes and a link' : notes ? 'with notes' : link ? 'with a link' : null;
  return join([minutes === null ? null : sayMinutes(minutes), entries.length > 1 ? `${entries.length} lectures` : extra]);
}

export const saySeva = (entries: Seva[]) => join(entries.map(({ description }) => description));

export const sayRoundCount = (count: number) => (count === 1 ? '1 round' : `${count} rounds`);

// Seva is counted in tasks and never in minutes.
export const sayTasks = (count: number) => (count === 1 ? '1 task' : `${count} tasks`);

// The whole seva row of a card. Null means it was not filled in.
export const saySevaRow = ({ noSeva, seva }: Pick<CardValues, 'noSeva' | 'seva'>) => (noSeva ? 'None' : saySeva(seva));

export function sayTimes({ wakeTime, sleepTime }: Pick<CardValues, 'wakeTime' | 'sleepTime'>, is24: boolean): string | null {
  const wake = wakeTime && `Up at ${sayTime(wakeTime, is24)}`;
  if (!sleepTime) return wake;
  return wake ? `${wake}, slept ${sayTime(sleepTime, is24)}` : `Slept ${sayTime(sleepTime, is24)}`;
}

export const sayPhoneWaste = (minutes: number | null) => (minutes === null ? null : minutes === 0 ? 'None' : sayMinutes(minutes));

// A card that was cleared is still there, but it says nothing. The server's private.is_filled is the same.
export const isFilled = ({ rounds, wakeTime, sleepTime, phoneWasteMinutes, reading, hearing, seva, noSeva }: CardValues) =>
  [rounds, wakeTime, sleepTime, phoneWasteMinutes].some((value) => value !== null) || reading.length + hearing.length + seva.length > 0 || noSeva;

export const goalMet = ({ rounds, malaGoal }: DayRounds) => rounds !== null && rounds >= malaGoal;

// How a day looks in the week and month views. A day without a card is empty too.
export type DayState = 'empty' | 'zero' | 'below' | 'met';

export function dayState(day: DayRounds | undefined): DayState {
  if (!day || day.rounds === null) return 'empty';
  if (day.rounds === 0) return 'zero';
  return goalMet(day) ? 'met' : 'below';
}

// What the screen reader says about the rounds of a day.
// Today is still going on, so it never says that the goal was missed.
export function sayDayRounds(day: DayRounds | undefined, isToday: boolean): string {
  if (!day || day.rounds === null) return 'rounds not filled in';
  if (isToday && !goalMet(day)) return `${day.rounds} of ${day.malaGoal} rounds so far`;
  return `${day.rounds} of ${day.malaGoal} rounds, ${goalMet(day) ? 'goal met' : 'goal not met'}`;
}

// The Today screen writes it in full, the past day screen has room for a short form only.
export function sayRounds({ rounds, malaGoal }: DayRounds, form: 'full' | 'short'): string {
  if (rounds === null) return 'Not filled yet';
  if (rounds === malaGoal) return 'Goal met';
  const count = Math.abs(malaGoal - rounds);
  const word = form === 'short' ? '' : count === 1 ? ' round' : ' rounds';
  return rounds > malaGoal ? `${count} extra${word}` : `${count}${word} to go`;
}
