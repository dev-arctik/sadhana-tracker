// src/features/reminder/__tests__/reminder-test.ts
// Tests for the evening reminder: which days get one, that a filled card takes it away, and that nothing of one account is left for the next.
import { openCards } from '@/features/card/__tests__/open-cards';
import { openNodeDb } from '@/lib/db/__tests__/node-db';
import { prepareDatabase } from '@/lib/db/migrations';

import { type Planned, planReminders } from '../plan';
import { createReminderTable } from '../reminder-table';
import { createReminders, isOffered, type NotificationPhone, type Permission } from '../reminders';
import { sayReminder, sayReminderRow } from '../words';

const evening = new Date(2026, 11, 29, 18, 0);
const settled = () => new Promise((resolve) => setTimeout(resolve, 5));
const days = (planned: Planned[]) => planned.map(({ day }) => day);

describe('the plan', () => {
  test('has one reminder for each of the next 7 days', () => {
    const planned = planReminders(evening, '21:00', () => false);
    expect(days(planned)).toEqual(['2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04']);
    expect(planned[0].at).toEqual(new Date(2026, 11, 29, 21, 0));
  });

  test('begins tomorrow when the time of today is over', () => {
    expect(days(planReminders(evening, '17:30', () => false))[0]).toBe('2026-12-30');
    expect(days(planReminders(evening, '18:00', () => false))[0]).toBe('2026-12-30');
  });

  test('leaves out a day that has something', () => {
    expect(days(planReminders(evening, '21:00', (day) => day === '2026-12-29'))[0]).toBe('2026-12-30');
  });

  test('names the day before for a time after midnight', () => {
    const [first] = planReminders(evening, '01:00', () => false);
    expect(first).toEqual({ day: '2026-12-29', at: new Date(2026, 11, 30, 1, 0) });
    expect(sayReminder(first.day).title).toBe('Your card for Tuesday');
    // Between midnight and 2 am it is still the day before.
    expect(days(planReminders(new Date(2026, 11, 30, 0, 30), '01:00', () => false))[0]).toBe('2026-12-29');
  });
});

function setUp(allowed: Permission = 'canAsk', answer: Permission = 'granted') {
  const db = openNodeDb();
  prepareDatabase(db);
  const clock = { now: evening };
  const phone = { allowed, planned: [] as Planned[], account: null as string | null, asked: 0 };
  const android: NotificationPhone = {
    permission: async () => phone.allowed,
    ask: async () => {
      phone.asked++;
      return (phone.allowed = answer);
    },
    plan: async (planned, account) => void Object.assign(phone, { planned, account }),
    clear: async () => void Object.assign(phone, { planned: [], account: null }),
  };
  const cards = openCards(db, () => clock.now);
  const reminders = createReminders(android, (account) => createReminderTable(db, account), () => clock.now);
  return { reminders, phone, cards, clock, state: () => reminders.getState().reminder };
}

describe('the reminder', () => {
  test('goes when one round is counted, and comes back when the card is empty again', async () => {
    const { reminders, phone, cards } = setUp();
    reminders.start('a', cards);
    expect(await reminders.turnOn('21:00', 'settings')).toBe(true);
    await settled();
    expect(phone).toMatchObject({ asked: 1, account: 'a' });
    expect(days(phone.planned)[0]).toBe('2026-12-29');
    cards.updateCard('2026-12-29', { rounds: 1 });
    await settled();
    expect(days(phone.planned)[0]).toBe('2026-12-30');
    cards.updateCard('2026-12-29', { rounds: null });
    await settled();
    expect(days(phone.planned)[0]).toBe('2026-12-29');
  });

  test('signing out takes away what is planned, also when it was turned on a moment before, and the same account gets it back', async () => {
    const { reminders, phone, cards } = setUp('granted');
    reminders.start('a', cards);
    await reminders.turnOn('21:00', 'settings');
    reminders.stop();
    await settled();
    expect(phone.planned).toEqual([]);
    reminders.start('b', cards);
    await settled();
    expect(phone.planned).toEqual([]);
    reminders.start('a', cards);
    await settled();
    expect(phone).toMatchObject({ account: 'a' });
    expect(phone.planned).toHaveLength(7);
  });

  test('a phone that says no leaves it off, and one that takes the permission away is said in Settings', async () => {
    const { reminders, phone, cards, state } = setUp('canAsk', 'refused');
    reminders.start('a', cards);
    expect(await reminders.turnOn('21:00', 'today')).toBe(false);
    expect(state()).toMatchObject({ time: null, isJustOn: false });
    phone.allowed = 'granted';
    expect(await reminders.turnOn('21:00', 'today')).toBe(true);
    expect(state()).toMatchObject({ time: '21:00', isJustOn: true });
    expect(sayReminderRow(state(), false)).toBe('9:00 pm, only if the card is empty');
    phone.allowed = 'refused';
    reminders.refresh();
    await settled();
    expect(sayReminderRow(state(), false)).toBe('Off, notifications are not allowed on this phone');
    expect(phone.planned).toEqual([]);
    reminders.turnOff();
    expect(sayReminderRow(state(), false)).toBe('Off');
  });

  test('is offered from the second day on, until the person has answered', () => {
    const { reminders, cards, clock, state } = setUp();
    reminders.start('a', cards);
    expect(isOffered(state(), '2026-12-29')).toBe(false);
    expect(isOffered(state(), '2026-12-30')).toBe(true);
    reminders.closeOffer();
    clock.now = new Date(2026, 11, 31, 9, 0);
    reminders.start('a', cards);
    expect(isOffered(state(), '2026-12-31')).toBe(false);
    reminders.start('b', cards);
    expect(isOffered(state(), '2027-01-01')).toBe(true);
  });
});
