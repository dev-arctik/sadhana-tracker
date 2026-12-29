// src/features/card/__tests__/open-cards.ts
// Test helper: the cards of a phone where nobody has signed in, as every phone was before there were accounts.
import { createOwners } from '@/features/account/owners';
import type { Db } from '@/lib/db/types';

import { createCardStore } from '../card-store';

export const openCards = (db: Db, now: () => Date) => createCardStore(db, createOwners(db, now).local(), now);
