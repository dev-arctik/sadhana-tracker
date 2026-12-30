// src/features/sharing/types.ts
// What a person shows to everybody with an account, and what somebody else shows to me.
import type { ItemName } from '@/features/card/items';
import type { CardValues } from '@/features/card/types';

// Which parts of the last 7 days others can see. The mala streak has no tick, because it is always shown while the profile is on.
export type Ticks = Readonly<Record<ItemName, boolean>>;

export type Sharing = { isVisible: boolean; ticks: Ticks };

export type SharedDay = CardValues & { date: string };

// The days of somebody else, newest first. Without days the server does not say what is ticked, so items is empty then.
export type Shared = { items: ItemName[]; days: SharedDay[] };
