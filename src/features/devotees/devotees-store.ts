// src/features/devotees/devotees-store.ts
// Keeps the list of my devotees and the cards of theirs that I have looked at, while I am signed in. It lives in memory only and is emptied at the sign-out.
// Every answer is checked against the account that asked for it, so a late one can never show up for the next person.
import type { Card } from '@/features/card/types';
import { type Trouble, troubleOf } from '@/features/people/problems';
import { createMemory } from '@/lib/memory';

import type { DevoteesServer } from './devotees-server';
import type { Devotee } from './types';

export type DevoteesState = {
  // Null until the server has answered once.
  list: Devotee[] | null;
  // By person, and then by the first day of the seven that were asked for.
  weeks: Readonly<Record<string, Readonly<Record<string, Card[]>>>>;
};

export const NO_DEVOTEES: DevoteesState = { list: null, weeks: {} };

// onGone is called for somebody whose days I may no longer see.
type Parts = { onGone: (person: string) => void };

type Job = { turn: number; shown: Map<string, number> };

const LIST = 'list';

export function createDevotees(server: DevoteesServer, { onGone }: Parts) {
  const { subscribe, getState, set } = createMemory(NO_DEVOTEES);
  let job: Job | null = null;

  // Whether this answer may be shown. It may not after a sign-out, after the devotee was forgotten, or when a newer one is there already.
  function take(mine: Job, turn: number, what: string, person = what): boolean {
    if (job !== mine || [what, person].some((one) => turn <= (mine.shown.get(one) ?? 0))) return false;
    mine.shown.set(what, turn);
    return true;
  }

  function forget(person: string) {
    const { list, weeks } = getState();
    job?.shown.set(person, job.turn);
    set({ list: list && list.filter(({ id }) => id !== person), weeks: Object.fromEntries(Object.entries(weeks).filter(([id]) => id !== person)) });
    onGone(person);
  }

  return {
    subscribe,
    getState,

    start() {
      job = { turn: 0, shown: new Map() };
      set(NO_DEVOTEES);
    },

    // Forgets everybody at once.
    stop() {
      job = null;
      set(NO_DEVOTEES);
    },

    async load(): Promise<Trouble | null> {
      const mine = job;
      if (!mine) return null;
      const turn = ++mine.turn;
      try {
        const list = await server.list();
        if (!take(mine, turn, LIST)) return null;
        const known = [...(getState().list ?? []).map(({ id }) => id), ...Object.keys(getState().weeks)];
        const gone = [...new Set(known)].filter((person) => !list.some(({ id }) => id === person));
        set({ list });
        gone.forEach(forget);
        return null;
      } catch (error) {
        return troubleOf(error);
      }
    },

    // The seven days from this day on.
    async loadWeek(person: string, from: string, to: string): Promise<Trouble | null> {
      const mine = job;
      if (!mine) return null;
      const turn = ++mine.turn;
      try {
        const cards = await server.cards(person, from, to);
        if (!take(mine, turn, `${person} ${from}`, person)) return null;
        const { weeks } = getState();
        if (cards) set({ weeks: { ...weeks, [person]: { ...weeks[person], [from]: cards } } });
        else forget(person);
        return null;
      } catch (error) {
        return troubleOf(error);
      }
    },
  };
}

export type Devotees = ReturnType<typeof createDevotees>;
