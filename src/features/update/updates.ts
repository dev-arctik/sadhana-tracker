// src/features/update/updates.ts
// Knows whether there is a newer version of the app. It asks when the app is opened, at most once a day, and a failure is silent.
import type { Db } from '@/lib/db/types';
import { createMemory } from '@/lib/memory';
import { toDay } from '@/lib/dates';

import { judge, type Latest, readLatest } from './latest';

export type UpdateState = {
  latest: Latest | null;
  verdict: 'none' | 'new' | 'must';
  // The version that the window was shown for. It comes once for each version.
  seen: number;
  // Null until the first answer since the app was started.
  isChecked: boolean | null;
  // "Fill in my card first" was touched. It holds until the app is started again.
  isPutOff: boolean;
};

type Parts = {
  // Returns the content of latest.json. Null when the app was built without its address.
  fetchLatest: (() => Promise<unknown>) | null;
  installed: number;
  now?: () => Date;
};

function readKept(text: string | null | undefined): Latest | null {
  try {
    return readLatest(JSON.parse(text ?? 'null'));
  } catch {
    return null;
  }
}

export function createUpdates(db: Db, { fetchLatest, installed, now = () => new Date() }: Parts) {
  db.runSync('INSERT OR IGNORE INTO updates (id) VALUES (1)', []);
  const kept = db.getFirstSync<{ latest: string | null; seen: number }>('SELECT latest, seen FROM updates WHERE id = 1', [])!;
  const latest = readKept(kept.latest);
  const { subscribe, getState, set } = createMemory<UpdateState>({ latest, verdict: judge(latest, installed), seen: kept.seen, isChecked: null, isPutOff: false });
  let checkedOn: string | null = null;
  let running = false;

  return {
    subscribe,
    getState,

    async check() {
      const today = toDay(now());
      if (!fetchLatest || running || checkedOn === today) return;
      running = true;
      try {
        const found = readLatest(await fetchLatest());
        if (!found) throw new Error('latest.json is not right.');
        checkedOn = today;
        db.runSync('UPDATE updates SET latest = ? WHERE id = 1', [JSON.stringify(found)]);
        set({ latest: found, verdict: judge(found, installed), isChecked: true });
      } catch {
        // No internet is part of normal use. Only the row in Settings says it.
        set({ isChecked: false });
      } finally {
        running = false;
      }
    },

    closeWindow() {
      const { latest: shown } = getState();
      if (!shown) return;
      db.runSync('UPDATE updates SET seen = ? WHERE id = 1', [shown.versionCode]);
      set({ seen: shown.versionCode });
    },

    putOff: () => set({ isPutOff: true }),
  };
}

export type Updates = ReturnType<typeof createUpdates>;

export function sayVersionRow({ latest, verdict, isChecked }: UpdateState): string | undefined {
  if (verdict !== 'none') return `Version ${latest!.versionName} is ready`;
  if (isChecked === null) return undefined;
  return isChecked ? 'You have the latest version' : 'Could not check for a new version';
}
