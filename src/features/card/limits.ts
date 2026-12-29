// src/features/card/limits.ts
// The limits of every value on a card, the same as in the database, with a plain message for each one that is broken.
// Each check returns the message to show, or null when the value is fine.
import { minutesSlept } from './times';
import type { CardValues, Draft, Hearing, Reading, Seva } from './types';

export const LIMITS = { rounds: 500, minutes: 1440, goal: 200, entries: 20, book: 200, notes: 2000, link: 500, seva: 300 };

// Thrown when a value may not be saved. Its message is written for the person using the app.
export class ValueProblem extends Error {}

export const TOO_MANY = `You can add up to ${LIMITS.entries} for one day.`;

// Counts letters the way the database does. JavaScript's own length counts an emoji as two.
const letters = (text: string) => [...text].length;

const isWhole = (value: number, min: number, max: number) => Number.isInteger(value) && value >= min && value <= max;

function checkText(name: string, text: string | null, max: number): string | null {
  const count = letters(text ?? '');
  return count > max ? `${name} can have up to ${max} letters. Now it has ${count}.` : null;
}

export const checkRounds = (rounds: number | null) => (rounds === null || isWhole(rounds, 0, LIMITS.rounds) ? null : `Rounds must be a whole number from 0 to ${LIMITS.rounds}.`);

export const checkGoal = (goal: number) => (isWhole(goal, 1, LIMITS.goal) ? null : `The goal must be a whole number from 1 to ${LIMITS.goal}.`);

export const checkMinutes = (minutes: number | null) => (minutes === null || isWhole(minutes, 0, LIMITS.minutes) ? null : `The time must be from 0 to ${LIMITS.minutes} minutes, which is 24 hours.`);

export function checkReading({ minutes, book }: Draft<Reading>): string | null {
  if (minutes === null) return 'Add the time you spent reading.';
  if (book !== null && !book.trim()) return 'Write the name of the book.';
  return checkMinutes(minutes) ?? checkText('The book name', book, LIMITS.book);
}

export function checkHearing({ minutes, notes, link }: Draft<Hearing>): string | null {
  if (minutes === null) return 'Add the time you spent hearing.';
  if (link !== null && !/^https?:\/\//i.test(link)) return 'The link must start with http:// or https://.';
  return checkMinutes(minutes) ?? checkText('The link', link, LIMITS.link) ?? checkText('The notes', notes, LIMITS.notes);
}

export function checkSeva({ description, minutes }: Seva): string | null {
  if (!description.trim()) return 'Write what seva you did.';
  return checkMinutes(minutes) ?? checkText('The seva', description, LIMITS.seva);
}

export function checkTimes(sleepTime: string | null, wakeTime: string | null): string | null {
  if (sleepTime === null || wakeTime === null || minutesSlept(sleepTime, wakeTime) > 0) return null;
  return 'The wake time is before the bed time. Please check am and pm.';
}

function checkEntries<Entry>(entries: Entry[], check: (entry: Entry) => string | null): string | null {
  if (entries.length > LIMITS.entries) return TOO_MANY;
  return entries.map(check).find((message) => message !== null) ?? null;
}

export function checkCard(card: CardValues): string | null {
  return (
    checkRounds(card.rounds) ??
    checkMinutes(card.phoneWasteMinutes) ??
    checkTimes(card.sleepTime, card.wakeTime) ??
    checkEntries(card.reading, checkReading) ??
    checkEntries(card.hearing, checkHearing) ??
    checkEntries(card.seva, checkSeva)
  );
}
