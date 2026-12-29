// src/features/card/stores.ts
// Opens the phone's database once and makes the two stores on top of it: saved cards, and drafts that are not saved yet.
import { openAppDatabase } from '@/lib/db/app-database';

import { createCardStore } from './card-store';
import { createDraftStore } from './draft-store';

const db = openAppDatabase();

export const cardStore = createCardStore(db);
export const draftStore = createDraftStore(db, cardStore.owner);
