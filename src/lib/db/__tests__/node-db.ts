// src/lib/db/__tests__/node-db.ts
// Test helper: a real SQLite database from Node, dressed up as the one on the phone, so the tables and their limits are truly tested.
import type { Db } from '../types';

// Jest cannot import "node:sqlite" directly, so it is asked for through the running Node process.
const { DatabaseSync } = process.getBuiltinModule('node:sqlite');

export function openNodeDb(path = ':memory:'): Db & { close(): void } {
  const db = new DatabaseSync(path);
  return {
    execSync: (sql) => db.exec(sql),
    runSync: (sql, params) => db.prepare(sql).run(...params),
    getFirstSync: <T>(sql: string, params: (string | number | null)[]) => (db.prepare(sql).get(...params) as T | undefined) ?? null,
    // Node returns rows without a prototype. Copying them makes them plain objects, as on the phone.
    getAllSync: <T>(sql: string, params: (string | number | null)[]) => db.prepare(sql).all(...params).map((row) => ({ ...row })) as T[],
    withTransactionSync(task) {
      db.exec('BEGIN');
      try {
        task();
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    close: () => db.close(),
  };
}
