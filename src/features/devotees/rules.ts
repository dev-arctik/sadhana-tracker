// src/features/devotees/rules.ts
// The order of the list of devotees, and which seven days and which day of a devotee are shown first.
import { DEFAULT_GOAL } from '@/features/card/limits';
import { isFilled } from '@/features/card/summary';
import type { Card } from '@/features/card/types';
import type { News } from '@/features/comments/types';
import type { Link } from '@/features/people/types';
import { addDays, daysFrom } from '@/lib/dates';

import type { Devotee } from './types';

// links has every active link with this devotee, because a counsellor can be the mentor as well. devotee is missing until the server has told about somebody new.
export type DevoteeEntry = { links: Link[]; devotee: Devotee | null; hasNews: boolean };

// New comments first, then the longest time without a card, then by name. Never a card counts as the longest time.
export function sortDevotees(links: Link[], list: Devotee[], news: News[]): DevoteeEntry[] {
  const lastCard = ({ devotee }: DevoteeEntry) => devotee?.lastCard ?? '';
  return [...new Set(links.map(({ person }) => person.id))]
    .map((id) => ({
      links: links.filter(({ person }) => person.id === id),
      devotee: list.find((devotee) => devotee.id === id) ?? null,
      hasNews: news.some(({ owner }) => owner === id),
    }))
    .sort((one, other) => Number(other.hasNews) - Number(one.hasNews) || lastCard(one).localeCompare(lastCard(other)) || one.links[0].person.name.localeCompare(other.links[0].person.name));
}

// The last of the seven days that have this day in them. The weeks are counted back from today.
export const weekEndOf = (day: string, today: string) => (day >= today ? today : addDays(today, -7 * Math.floor(daysFrom(day, today) / 7)));

export const weekOf = (end: string) => [-6, -5, -4, -3, -2, -1, 0].map((offset) => addDays(end, offset));

// A day without a card, for the empty places in the table.
export const noCard = (date: string): Card => ({ date, malaGoal: DEFAULT_GOAL, rounds: null, wakeTime: null, sleepTime: null, phoneWasteMinutes: null, reading: [], hearing: [], seva: [], noSeva: false });

// What is shown below the table until the guide touches a day: the newest one with something in it.
export const firstDay = (cards: Card[], end: string) => cards.filter(isFilled).at(-1)?.date ?? end;
