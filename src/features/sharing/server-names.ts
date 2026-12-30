// src/features/sharing/server-names.ts
// Translates between the ticks and shared days of the server and those of the app.
import { ITEM_NAMES, type ItemName } from '@/features/card/items';
import type { Hearing, Reading, Seva } from '@/features/card/types';

import type { Shared, SharedDay, Sharing, Ticks } from './types';

const COLUMNS = { rounds: 'show_rounds', reading: 'show_reading', hearing: 'show_hearing', seva: 'show_seva', times: 'show_wake_sleep', phoneWaste: 'show_phone_waste' } as const satisfies Record<ItemName, string>;

export type TickRow = Record<(typeof COLUMNS)[ItemName], boolean>;

export const TICK_COLUMNS = Object.values(COLUMNS).join(', ');

export const toTicks = (row: TickRow) => Object.fromEntries(ITEM_NAMES.map((item) => [item, row[COLUMNS[item]]])) as Ticks;

// Only what is changed, so a tick that was set on another phone meanwhile stays.
export const toTickRow = (ticks: Partial<Ticks>): Partial<TickRow> => Object.fromEntries(ITEM_NAMES.filter((item) => ticks[item] !== undefined).map((item) => [COLUMNS[item], ticks[item]]));

// The part of a sharing that one touch changes.
export type SharingChange = Partial<Pick<Sharing, 'isVisible'>> & { ticks?: Partial<Ticks> };

export type FriendDay = {
  card_date: string;
  rounds?: number | null;
  reading?: Reading[];
  hearing?: Hearing[];
  seva?: Seva[];
  no_seva?: boolean;
  wake_time?: string | null;
  sleep_time?: string | null;
  phone_waste_minutes?: number | null;
};

// The server writes a day only with the parts that are ticked, so the keys say which ones these are.
const KEYS: Record<ItemName, keyof FriendDay> = { rounds: 'rounds', reading: 'reading', hearing: 'hearing', seva: 'seva', times: 'wake_time', phoneWaste: 'phone_waste_minutes' };

// The server writes a time with seconds here.
const toTime = (time: string | null | undefined) => time?.slice(0, 5) ?? null;

const toDay = (day: FriendDay): SharedDay => ({
  date: day.card_date,
  rounds: day.rounds ?? null,
  reading: day.reading ?? [],
  hearing: day.hearing ?? [],
  seva: day.seva ?? [],
  noSeva: day.no_seva ?? false,
  wakeTime: toTime(day.wake_time),
  sleepTime: toTime(day.sleep_time),
  phoneWasteMinutes: day.phone_waste_minutes ?? null,
});

// Null when nothing is ticked, or the person is hidden.
export function toShared(days: FriendDay[] | undefined): Shared | null {
  if (!days) return null;
  return { items: ITEM_NAMES.filter((item) => days.some((day) => KEYS[item] in day)), days: days.map(toDay) };
}
