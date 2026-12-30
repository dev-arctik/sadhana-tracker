// src/features/card/stores.ts
// Opens the phone's database once, and the two stores of the person who uses the app now: saved cards, and drafts that are not saved yet.
import { nativeBuildVersion } from 'expo-application';

import { createOwners } from '@/features/account/owners';
import { createClosedNotices } from '@/features/people/closed-notices';
import { createReminderTable } from '@/features/reminder/reminder-table';
import { createSyncStore } from '@/features/sync/sync-store';
import { fetchLatest } from '@/features/update/fetch-latest';
import { createUpdates } from '@/features/update/updates';
import { openAppDatabase } from '@/lib/db/app-database';

import { type CardStore, createCardStore } from './card-store';
import { createDraftStore, type DraftStore } from './draft-store';

const db = openAppDatabase();

export const owners = createOwners(db);

// Empty until openStores is called. No screen that uses them is shown before that.
export let cardStore: CardStore;
export let draftStore: DraftStore;

// Call it only while no card screen is open. Those screens expect that their store stays the same.
export function openStores(owner: string): CardStore {
  cardStore = createCardStore(db, owner);
  draftStore = createDraftStore(db, owner);
  return cardStore;
}

export const reminderTable = (account: string) => createReminderTable(db, account);

export const updates = createUpdates(db, { fetchLatest, installed: Number(nativeBuildVersion) });

export const closedNotices = (account: string) => createClosedNotices(db, account);

// What sync needs to exchange the cards that are open now.
export const openSyncStore = () => [createSyncStore(db, cardStore.owner, cardStore.refresh), cardStore] as const;
