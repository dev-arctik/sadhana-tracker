// dev/database.mjs
// Makes a small Postgres in memory with all migrations applied, for the local database tests and the stand-in server.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { PGlite } from '@electric-sql/pglite';
import { pgtap } from '@electric-sql/pglite-pgtap';

export const ROOT = join(import.meta.dirname, '..');

export const sqlFiles = (folder) =>
  readdirSync(join(ROOT, folder))
    .filter((file) => file.endsWith('.sql'))
    .sort()
    .map((file) => ({ file, sql: readFileSync(join(ROOT, folder, file), 'utf8') }));

export async function openDatabase() {
  const db = await PGlite.create({ extensions: { pgtap } });
  await db.exec('set search_path = public, extensions');
  await db.exec(readFileSync(join(import.meta.dirname, 'stand-in-supabase.sql'), 'utf8'));
  for (const { sql } of sqlFiles('supabase/migrations')) await db.exec(sql);
  return db;
}
