// src/features/sync/sync.ts
// Decides when to send and fetch, and in which order: send the time zone, fetch goals, send goals, send cards, fetch cards.
// The order matters: a card is judged by the goal of its day, so the goals must be the same on both sides first.
import type { CardStore } from '@/features/card/card-store';

import type { SyncStore } from './sync-store';
import { SyncProblem, type SyncServer, type Trouble } from './sync-server';

// Several quick touches on the plus button become one card on its way.
const AFTER_EDIT = 3000;
const LATE = 24 * 60 * 60 * 1000;
// The waits after failures in a row. The last one stays.
const RETRY = [30, 60, 120, 300, 900].map((seconds) => seconds * 1000);

export type SyncState = {
  // Days that can be sent and are not yet.
  waiting: number;
  // One of them has been waiting for more than a day. A shorter time without internet is normal.
  late: boolean;
  // The server says that the phone's date is ahead. Only the person can correct it.
  wrongDate: boolean;
  // A day that the server did not take. It has to be looked at and saved again.
  refused: string | null;
};

export const NOTHING: SyncState = { waiting: 0, late: false, wrongDate: false, refused: null };

// What is only on this phone: the days of cards and the newest goal. ready: how many of them a try could send now, because their day has come. offline: the last try got no answer at all.
export type Left = { days: string[]; goal: number | null; ready: { cards: number; goals: number }; offline: boolean };

export const NOTHING_LEFT: Left = { days: [], goal: null, ready: { cards: 0, goals: 0 }, offline: false };

export const isAllSent = ({ days, goal }: Left) => days.length === 0 && goal === null;

type Cards = Pick<CardStore, 'subscribe'>;

// One account with its open cards. When the person signs out, it is stopped for good and writes nothing any more.
type Job = { account: string; store: SyncStore; stopped: boolean; leave: () => void; tryRefused: boolean };

class Stopped extends Error {}

export function createSync(server: SyncServer, timeZone: () => string) {
  const listeners = new Set<() => void>();
  let state = NOTHING;
  let job: Job | null = null;
  let running: Promise<Trouble | null> | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let failures = 0;
  let wrongDate = false;
  let hasInternet = false;
  let paused = false;

  // The same object is kept until something changes, which is how React knows.
  function look() {
    const { ready = 0, since = null } = job?.store.unsent() ?? {};
    const late = since !== null && Date.now() - Date.parse(since) > LATE;
    const refused = job?.store.refusedDay() ?? null;
    if (state.waiting === ready && state.late === late && state.wrongDate === wrongDate && state.refused === refused) return;
    state = { waiting: ready, late, wrongDate, refused };
    listeners.forEach((listener) => listener());
  }

  function plan(wait: number) {
    clearTimeout(timer);
    timer = setTimeout(() => void run(), wait);
  }

  async function exchange(mine: Job) {
    const { account, store, tryRefused } = mine;
    // After each answer: the person may have signed out while it was on its way.
    async function ask<Answer>(question: Promise<Answer>): Promise<Answer> {
      try {
        return await question;
      } finally {
        if (mine.stopped) throw new Stopped();
      }
    }

    const zone = timeZone();
    if (zone !== store.timeZone()) {
      try {
        await ask(server.sendTimeZone(account, zone));
      } catch (error) {
        // The server does not know this name. It keeps the one it has, and everything else goes on.
        if (!(error instanceof SyncProblem) || error.trouble !== 'refused') throw error;
      }
      store.keepTimeZone(zone);
    }

    let goals = await ask(server.goals(account));
    store.takeGoals(goals);
    // One after the other until none is left, because the person may choose again while the last choice is on its way.
    for (let [goal] = store.goalsToSend(); goal; [goal] = store.goalsToSend()) {
      try {
        goals = await ask(server.sendGoal(account, goal));
        store.takeGoals(goals, goal);
      } catch (error) {
        if (!(error instanceof SyncProblem)) throw error;
        if (error.trouble === 'wrongDate') {
          // All that follow start even later.
          wrongDate = true;
          break;
        }
        if (error.trouble !== 'refused') throw error;
        store.dropGoal(goal, goals);
      }
    }

    for (const date of store.daysToSend({ refusedToo: tryRefused })) {
      const card = store.cardToSend(date);
      if (!card) continue;
      try {
        store.takeAnswer(card, await ask(server.sendCard(account, card)));
      } catch (error) {
        if (!(error instanceof SyncProblem)) throw error;
        if (error.trouble === 'wrongDate') wrongDate = true;
        else if (error.trouble === 'refused') store.refuse(card);
        else throw error;
      }
    }
    mine.tryRefused = false;

    const parts = server.cards(account, store.fetchedUntil());
    for (let part = await ask(parts.next()); !part.done; part = await ask(parts.next())) store.takeCards(part.value);
  }

  async function work(mine: Job): Promise<Trouble | null> {
    wrongDate = false;
    try {
      await exchange(mine);
      failures = 0;
      // Something was changed in the meantime, or waits for the right date.
      const { ready, goals } = mine.store.unsent();
      if (wrongDate) plan(RETRY.at(-1)!);
      else if (ready + goals > 0) plan(AFTER_EDIT);
      return wrongDate ? 'wrongDate' : null;
    } catch (error) {
      if (mine.stopped) return 'later';
      if (!(error instanceof SyncProblem)) console.error(error);
      plan(RETRY[Math.min(failures++, RETRY.length - 1)]);
      return error instanceof SyncProblem ? error.trouble : 'later';
    } finally {
      if (!mine.stopped) look();
    }
  }

  // One at a time. Whoever asks during a run waits for the same one.
  function run(): Promise<Trouble | null> {
    if (!job || paused) return Promise.resolve(null);
    if (running) return running;
    clearTimeout(timer);
    const now = work(job).finally(() => {
      if (running === now) running = null;
    });
    running = now;
    return now;
  }

  function stop() {
    clearTimeout(timer);
    if (!job) return;
    job.stopped = true;
    job.leave();
    job = null;
    // What is still on its way belongs to the account before. The next one does not wait for it.
    running = null;
    failures = 0;
    wrongDate = false;
    look();
  }

  const left = (offline = false): Left => (job ? { ...job.store.left(), offline } : NOTHING_LEFT);

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    getState: () => state,

    start(account: string, store: SyncStore, cards: Cards) {
      stop();
      const leave = cards.subscribe(() => {
        look();
        const { ready, goals } = store.unsent();
        // During a run nothing has to be planned, it looks again at its end.
        if (ready + goals > 0 && !running) plan(AFTER_EDIT);
      });
      job = { account, store, stopped: false, leave, tryRefused: true };
      look();
      void run();
    },

    stop,

    // This version of the app is too old for the server. The cards stay on the phone and are still counted as not sent.
    pause(on: boolean) {
      if (paused === on) return;
      paused = on;
      if (on) clearTimeout(timer);
      else void run();
    },

    // When the app is opened again or left.
    wake: () => run(),

    // Android reports the internet again every few seconds, whenever the strength of the Wi-Fi changes. Only its return matters.
    // Returns whether it has just come back.
    noticeInternet(isThere: boolean): boolean {
      const isBack = isThere && !hasInternet;
      hasInternet = isThere;
      if (isBack) void run();
      return isBack;
    },

    left: () => left(),

    // Tries to send everything now, for as long as the person can be asked to wait. Returns what is left.
    async finish(patience: number): Promise<Left> {
      let late = false;
      let trouble: Trouble | null = null;
      let clock;
      const limit = new Promise<null>((resolve) => {
        clock = setTimeout(() => {
          late = true;
          resolve(null);
        }, patience);
      });
      // A run that has already begun may miss the last edit, so there can be a second one.
      for (let turn = 0; turn < 2 && !late && !isAllSent(left()); turn++) trouble = await Promise.race([run(), limit]);
      clearTimeout(clock);
      return left(trouble === 'offline');
    },
  };
}

export type Sync = ReturnType<typeof createSync>;
