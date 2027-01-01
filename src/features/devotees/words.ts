// src/features/devotees/words.ts
// What the app says about the days of a devotee. It never says that a day was missed, the date of the last card is enough.
import type { Trouble } from '@/features/people/problems';
import { sayTrouble } from '@/features/people/words';
import { dayList, shortWeekday } from '@/lib/dates';

import type { Devotee } from './types';

// Only for somebody without a card in the seven days that the row shows.
export function sayLastCard({ lastCard }: Pick<Devotee, 'lastCard'>, days: string[], today: string): string | null {
  if (lastCard === null) return 'No card yet';
  return lastCard >= days[0] ? null : `Last card ${dayList([lastCard], today)}`;
}

// The boxes of a row, for the screen reader.
export const sayBoxes = ({ rounds }: Pick<Devotee, 'rounds'>, days: string[]) =>
  days.map((day) => `${shortWeekday(day)}: ${rounds[day]?.rounds === undefined || rounds[day].rounds === null ? 'not filled in' : `${rounds[day].rounds} of ${rounds[day].malaGoal}`}`).join(', ');

export const NO_DAY = 'Nothing is filled in for this day.';
export const NO_DAY_COMMENT = 'You can write a comment when this day is filled in.';
// Says nothing about the cards, because the devotee can still be there under another link.
export const ENDED = 'This link has ended.';
// Above days that could not be fetched again.
export const sayOldDays = (trouble: Trouble) => (trouble === 'offline' ? 'No internet. These days may be old.' : sayTrouble(trouble));
export const sayNoDays = (name: string) => `You need internet to see the days of ${name}.`;
