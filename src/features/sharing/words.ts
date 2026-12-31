// src/features/sharing/words.ts
// What the app says about sharing: on the page "What others see", in Settings, and about the days of somebody else.
import { ITEM_NAMES, type ItemName } from '@/features/card/items';
import { sayMinutes, sayRoundCount, sayTasks, sayTimes, total } from '@/features/card/summary';
import type { Trouble } from '@/features/people/problems';
import { sayTrouble } from '@/features/people/words';

import type { SharedDay, Sharing } from './types';

export const BOXES: Record<ItemName, string> = {
  rounds: 'Rounds of each day',
  reading: 'Reading, with the book',
  hearing: 'Lecture hearing, with notes and link',
  seva: 'Seva, with what you did',
  times: 'Wake and sleep times',
  phoneWaste: 'Phone waste',
};

const IN_SENTENCE: Record<ItemName, string> = {
  rounds: 'rounds',
  reading: 'reading',
  hearing: 'lecture hearing with notes and links',
  seva: 'seva with what you did',
  times: 'wake and sleep times',
  phoneWaste: 'phone waste',
};

const IN_ROW: Record<ItemName, string> = { ...IN_SENTENCE, hearing: 'lecture hearing', seva: 'seva' };

const inWords = (parts: string[]) => (parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`);

const ticked = ({ ticks }: Sharing) => ITEM_NAMES.filter((item) => ticks[item]);

export function saySharing(sharing: Sharing): string {
  if (!sharing.isVisible) return 'Other people see only your name.';
  // Everything that private.friend_profile gives and may_see allows, because people decide by this sentence.
  const always = 'Anyone with an account can see your name, photo, temple or city, role and mala streak.';
  const items = ticked(sharing);
  return items.length === 0 ? always : `${always} They also see your ${inWords(items.map((item) => IN_SENTENCE[item]))} of the last 7 days.`;
}

// The short form for the row in Settings.
export function saySharingShort(sharing: Sharing): string {
  if (!sharing.isVisible) return 'Only your name';
  const items = ticked(sharing);
  if (items.length > 2) return `Profile, mala streak and ${items.length} more`;
  return inWords(['Profile', 'mala streak', ...items.map((item) => IN_ROW[item])]);
}

export const sayNotChanged = (trouble: Trouble) => `This was not changed. ${sayTrouble(trouble)}`;

const sum = (values: (number | null)[]) => total(values.map((minutes) => ({ minutes })));
const inTime = (minutes: number | null) => (minutes === null ? null : minutes === 0 ? 'None' : sayMinutes(minutes));

// One line about all shared days together. Null when the part was never filled in. The days come with the newest first.
export function sayWeek(item: ItemName, days: SharedDay[], is24: boolean): string | null {
  if (item === 'rounds') {
    const rounds = sum(days.map((day) => day.rounds));
    return rounds === null ? null : sayRoundCount(rounds);
  }
  if (item === 'seva') {
    const tasks = days.flatMap(({ seva }) => seva).length;
    return tasks > 0 ? sayTasks(tasks) : days.some(({ noSeva }) => noSeva) ? 'None' : null;
  }
  if (item === 'times') return days.map((day) => sayTimes(day, is24)).find((times) => times !== null) ?? null;
  if (item === 'phoneWaste') return inTime(sum(days.map((day) => day.phoneWasteMinutes)));
  return inTime(sum(days.flatMap((day) => day[item].map(({ minutes }) => minutes))));
}
