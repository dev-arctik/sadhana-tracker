// src/lib/db/types.ts
// The few database actions this app uses. expo-sqlite provides them on the phone and Node's own SQLite provides them in the tests.
export type Value = string | number | null;

export interface Db {
  execSync(sql: string): void;
  runSync(sql: string, params: Value[]): unknown;
  getFirstSync<T>(sql: string, params: Value[]): T | null;
  getAllSync<T>(sql: string, params: Value[]): T[];
  withTransactionSync(task: () => void): void;
}
