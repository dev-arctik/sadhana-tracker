// src/lib/db/app-database.ts
// Opens the one database file on the phone and brings it up to date before anything reads it.
import { openDatabaseSync } from 'expo-sqlite';

import { prepareDatabase } from './migrations';
import type { Db } from './types';

export function openAppDatabase(): Db {
  const db = openDatabaseSync('sadhana.db');
  prepareDatabase(db);
  return db;
}
