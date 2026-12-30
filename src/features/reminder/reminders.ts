// src/features/reminder/reminders.ts
// The evening reminder of the account that is open: its time, whether the phone allows it, and what is planned. It plans again whenever a card changes.
import type { CardStore } from '@/features/card/card-store';
import { isFilled } from '@/features/card/summary';
import { sadhanaDay } from '@/lib/dates';
import { createMemory } from '@/lib/memory';

import { type Planned, planReminders } from './plan';
import type { ReminderRow, ReminderTable } from './reminder-table';

// canAsk: Android has not been asked yet, or would show its question again.
export type Permission = 'granted' | 'canAsk' | 'refused';

export type NotificationPhone = {
  permission: () => Promise<Permission>;
  ask: () => Promise<Permission>;
  // Takes away everything that was planned before.
  plan: (reminders: Planned[], account: string) => Promise<void>;
  clear: () => Promise<void>;
};

// permission is null until the phone has answered. isJustOn: it was turned on from Today a moment ago, and Today says so once.
export type ReminderState = (ReminderRow & { permission: Permission | null; isJustOn: boolean }) | null;

type Cards = Pick<CardStore, 'subscribe' | 'getCard'>;
type Job = { account: string; table: ReminderTable; cards: Cards; leave: () => void; planned: string | null };

export function createReminders(phone: NotificationPhone, openTable: (account: string) => ReminderTable, now: () => Date = () => new Date()) {
  const { subscribe, getState, set: change } = createMemory<{ reminder: ReminderState }>({ reminder: null });
  let job: Job | null = null;
  // One after the other, or two plans could end up mixed on the phone.
  let work: Promise<void> = Promise.resolve();

  const current = () => getState().reminder;
  const set = (part: Partial<NonNullable<ReminderState>>) => change({ reminder: { ...current()!, ...part } });

  function plan() {
    const mine = job;
    if (!mine) return;
    const { time, permission } = current()!;
    // Until the phone has answered, what was planned at the last opening stays.
    if (permission === null) return;
    const reminders = time && permission === 'granted' ? planReminders(now(), time, (day) => isFilled(mine.cards.getCard(day))) : [];
    // Most changes of a card change nothing here, for example the second round of the day.
    const text = JSON.stringify(reminders);
    if (text === mine.planned) return;
    mine.planned = text;
    work = work.then(async () => {
      if (job === mine && mine.planned === text) await phone.plan(reminders, mine.account);
    }).catch((error) => {
      console.error(error);
      mine.planned = null;
    });
  }

  async function look() {
    const mine = job;
    const permission = await phone.permission();
    if (job !== mine || !mine) return;
    if (permission !== current()!.permission) set({ permission });
    plan();
  }

  function stop() {
    if (!job) return;
    job.leave();
    job = null;
    change({ reminder: null });
    work = work.then(phone.clear).catch(console.error);
  }

  return {
    subscribe,
    getState,

    // Whose reminder it is. Null while nobody is signed in.
    account: () => job?.account ?? null,

    start(account: string, cards: Cards) {
      stop();
      const table = openTable(account);
      job = { account, table, cards, leave: cards.subscribe(plan), planned: null };
      change({ reminder: { ...table.open(sadhanaDay(now())), permission: null, isJustOn: false } });
      void look().catch(console.error);
    },

    // Removes everything that is planned, because the next person on this phone must not see it.
    stop,

    // When the app is opened again: the permission can have been changed in the phone's settings, and the next days come closer.
    refresh: () => void look().catch(console.error),

    // Returns whether it is on now. When not, the phone does not allow it.
    async turnOn(time: string, from: 'today' | 'settings'): Promise<boolean> {
      const mine = job;
      if (!mine) return false;
      const known = await phone.permission();
      const permission = known === 'canAsk' ? await phone.ask() : known;
      if (job !== mine) return false;
      set({ permission });
      if (permission !== 'granted') return false;
      mine.table.keep(time);
      set({ time, isOfferClosed: true, isJustOn: from === 'today' });
      plan();
      return true;
    },

    turnOff() {
      job?.table.keep(null);
      if (job) set({ time: null, isOfferClosed: true, isJustOn: false });
      plan();
    },

    // "Not now" on Today. Settings still has the reminder.
    closeOffer() {
      job?.table.keep(current()!.time);
      if (job) set({ isOfferClosed: true });
    },

    // The note on Today was seen.
    forgetNote() {
      if (current()?.isJustOn) set({ isJustOn: false });
    },
  };
}

export type Reminders = ReturnType<typeof createReminders>;

// Offered from the day after the account was first opened on this phone.
export const isOffered = (reminder: ReminderState, today: string) => reminder !== null && !reminder.isOfferClosed && reminder.time === null && reminder.since < today;
