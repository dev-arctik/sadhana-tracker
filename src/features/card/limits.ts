// src/features/card/limits.ts
// The limits of every value on a card, the same as in the database, with a plain message for each one that is broken.
// Each check returns the message to show, or null when the value is fine. The checks of an entry also say which fields it is about.
import { letters } from '@/lib/letters';
import { visibleLetters } from '@/lib/tidy';

import { sayMinutes } from './summary';
import { minutesSlept } from './times';
import type { CardValues, Draft, Hearing, Reading, Seva } from './types';

export const LIMITS = { rounds: 500, minutes: 1440, goal: 200, entries: 20, book: 200, notes: 2000, link: 500, seva: 300 };

// The number of rounds that an initiated devotee chants, used until the person has chosen a goal.
export const DEFAULT_GOAL = 16;

// A normal night is far shorter. With am and pm mixed up, a night of 4 hours or more becomes 16 hours or more.
const LONGEST_SLEEP = 16 * 60;

// A web address: http or https, a name with a dot in it, and no spaces anywhere.
const WEB_LINK = /^https?:\/\/[^\s/?#@.:]+(\.[^\s/?#@.:]+)+(:\d+)?([/?#]\S*)?$/i;

export const isWebLink = (link: string) => WEB_LINK.test(link);

// Thrown when a value may not be saved. Its message is written for the person using the app.
export class ValueProblem extends Error {}

export const TOO_MANY = `You can add up to ${LIMITS.entries} for one day.`;

export type Field = 'minutes' | 'book' | 'notes' | 'link' | 'description';
export type Problem = { message: string; fields: Field[] };

const at = (field: Field, message: string | null): Problem | null => (message === null ? null : { message, fields: [field] });

const isWhole = (value: number, min: number, max: number) => Number.isInteger(value) && value >= min && value <= max;

export function checkText(name: string, text: string | null, max: number): string | null {
  const count = letters(text ?? '');
  return count > max ? `${name} can have up to ${max} letters. Now it has ${count}.` : null;
}

export const checkRounds = (rounds: number | null) => (rounds === null || isWhole(rounds, 0, LIMITS.rounds) ? null : `Rounds must be a whole number from 0 to ${LIMITS.rounds}.`);

export const checkGoal = (goal: number) => (isWhole(goal, 1, LIMITS.goal) ? null : `The goal must be a whole number from 1 to ${LIMITS.goal}.`);

export const checkMinutes = (minutes: number | null) => (minutes === null || isWhole(minutes, 0, LIMITS.minutes) ? null : `The time must be from 0 to ${LIMITS.minutes} minutes, which is 24 hours.`);

export function checkReading({ minutes, book }: Draft<Reading>): Problem | null {
  const noName = book !== null && !book.trim();
  if (minutes === null && noName) return { message: 'Add the time you spent reading and the name of the book.', fields: ['minutes', 'book'] };
  if (minutes === null) return at('minutes', 'Add the time you spent reading.');
  if (noName) return at('book', 'Write the name of the book.');
  return at('minutes', checkMinutes(minutes)) ?? at('book', checkText('The book name', book, LIMITS.book));
}

export function checkHearing({ minutes, notes, link }: Draft<Hearing>): Problem | null {
  if (minutes === null) return at('minutes', 'Add the time you spent hearing.');
  if (link !== null && !isWebLink(link)) return at('link', 'This link does not look right. Copy the whole link, such as https://youtube.com/watch.');
  return at('minutes', checkMinutes(minutes)) ?? at('link', checkText('The link', link, LIMITS.link)) ?? at('notes', checkText('The notes', notes, LIMITS.notes));
}

export function checkSeva({ description, minutes }: Seva): Problem | null {
  if (visibleLetters(description) === 0) return at('description', 'Write what seva you did.');
  return at('minutes', checkMinutes(minutes)) ?? at('description', checkText('The seva', description, LIMITS.seva));
}

// am and pm mixed up is the most likely slip, but a phone that is set to 24 hours never shows them.
export function checkTimes(sleepTime: string | null, wakeTime: string | null, is24 = false): string | null {
  const advice = is24 ? 'Please check both times.' : 'Please check am and pm.';
  if (sleepTime === null || wakeTime === null) return null;
  const slept = minutesSlept(sleepTime, wakeTime);
  if (slept <= 0) return `The wake time is before the bed time. ${advice}`;
  return slept < LONGEST_SLEEP ? null : `That would be ${sayMinutes(slept)} of sleep. ${advice}`;
}

function checkEntries<Entry>(entries: Entry[], check: (entry: Entry) => Problem | null): string | null {
  if (entries.length > LIMITS.entries) return TOO_MANY;
  return entries.map(check).find((problem) => problem !== null)?.message ?? null;
}

export const checkNoSeva = ({ noSeva, seva }: Pick<CardValues, 'noSeva' | 'seva'>) => (noSeva && seva.length > 0 ? 'A day has either no seva or a seva you did, not both.' : null);

const checkBothTimes = ({ sleepTime, wakeTime }: CardValues) => checkTimes(sleepTime, wakeTime);

const CHECKS: { [Part in keyof CardValues]: (card: CardValues) => string | null } = {
  rounds: ({ rounds }) => checkRounds(rounds),
  phoneWasteMinutes: ({ phoneWasteMinutes }) => checkMinutes(phoneWasteMinutes),
  sleepTime: checkBothTimes,
  wakeTime: checkBothTimes,
  reading: ({ reading }) => checkEntries(reading, checkReading),
  hearing: ({ hearing }) => checkEntries(hearing, checkHearing),
  seva: (card) => checkNoSeva(card) ?? checkEntries(card.seva, checkSeva),
  noSeva: checkNoSeva,
};

// Checks only the parts being changed. Otherwise a value saved before a rule became stricter would block every other change to that day.
export function checkCard(card: CardValues, parts: (keyof CardValues)[]): string | null {
  return parts.map((part) => CHECKS[part](card)).find((message) => message !== null) ?? null;
}
