// src/features/comments/words.ts
// What the app says about comments. The words are from docs/ui/people-screens.md, 1.10.
import { checkText } from '@/features/card/limits';
import { sayTime, toTime } from '@/features/card/times';
import type { Reason } from '@/features/people/problems';
import { sayTrouble } from '@/features/people/words';
import { dayList, toDay } from '@/lib/dates';
import { visibleLetters } from '@/lib/tidy';

// The same as in the database.
export const MOST_LETTERS = 1000;

export const checkComment = (text: string) => (visibleLetters(text) === 0 ? 'Write something first.' : checkText('The comment', text, MOST_LETTERS));

// "8:20 pm", or "28 December, 8:20 pm" when it was written on another date than today.
export function sayWhen(at: string, now: Date, is24: boolean): string {
  const date = new Date(at);
  const time = sayTime(toTime(date.getHours(), date.getMinutes()), is24);
  return toDay(date) === toDay(now) ? time : `${dayList([toDay(date)], toDay(now))}, ${time}`;
}

export const sayOnlyYou = (name: string, isLinked: boolean | null) => (isLinked === false ? 'Only you can read this now. The link has ended.' : `Only you and ${name} can read this`);

export const saySendProblem = (reason: Reason) => (reason === 'notAllowed' ? 'You can no longer write here. Nothing was sent.' : sayTrouble(reason === 'offline' ? 'offline' : 'down'));
