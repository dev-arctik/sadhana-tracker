// src/features/sharing/__tests__/sharing-test.ts
// Tests for what others see: with the project's real SQL, that exactly the ticked parts arrive, and in plain rules, how they are said.
import { isItemName, ITEM_NAMES } from '@/features/card/items';
import { createMeetings } from '@/features/people/__tests__/meetings';
import { createPhone, day, testServer } from '@/features/sync/__tests__/phones';

import { toShared, toTicks } from '../server-names';
import type { Sharing, Ticks } from '../types';
import { sayNotChanged, saySharing, saySharingShort, sayWeek } from '../words';

const server = testServer();
const { someone, phoneOf } = createMeetings(server);

const NOTHING: Ticks = { rounds: false, reading: false, hearing: false, seva: false, times: false, phoneWaste: false };
const sharing = (ticks: Partial<Ticks>, isVisible = true): Sharing => ({ isVisible, ticks: { ...NOTHING, ...ticks } });

async function meet() {
  const me = await someone({ name: 'Ananda' });
  const mine = await createPhone(server, day(0)).signIn(me);
  await mine.meet(me);
  const theirs = await phoneOf(await someone({ name: 'Stranger' }));
  mine.cards.updateCard(day(1), { rounds: 16, wakeTime: '04:10', sleepTime: '21:45', phoneWasteMinutes: 20, reading: [{ minutes: 45, book: 'Bhagavad-gita' }], hearing: [{ minutes: 20, notes: 'On humility', link: 'https://a.in/x' }], seva: [{ description: 'Kitchen' }] });
  mine.cards.updateCard(day(8), { rounds: 99 });
  await mine.sync.wake();
  const look = async () => {
    expect(await theirs.people.loadPerson(me.id)).toBeNull();
    return theirs.people.getState().people[me.id]!;
  };
  return { mine, look };
}

test('a stranger gets only what is ticked, and only of the last 7 days', async () => {
  const { mine, look } = await meet();
  expect(mine.people.getState().me!.sharing).toEqual(sharing({}));
  expect((await look()).shared).toBeNull();

  expect(await mine.people.share({ ticks: { reading: true } })).toBeNull();
  expect(await mine.people.share({ ticks: { times: true } })).toBeNull();
  expect(mine.people.getState().me!.sharing).toEqual(sharing({ reading: true, times: true }));
  expect((await look()).shared).toEqual({
    items: ['reading', 'times'],
    days: [{ date: day(1), rounds: null, reading: [{ minutes: 45, book: 'Bhagavad-gita' }], hearing: [], seva: [], noSeva: false, wakeTime: '04:10', sleepTime: '21:45', phoneWasteMinutes: null }],
  });

  expect(await mine.people.share({ ticks: { reading: false } })).toBeNull();
  expect((await look()).shared?.items).toEqual(['times']);
});

test('hiding the profile leaves only the name, and the ticks count again afterwards', async () => {
  const { mine, look } = await meet();
  await mine.people.share({ ticks: { seva: true } });
  expect(await mine.people.share({ isVisible: false })).toBeNull();
  expect(await look()).toMatchObject({ name: 'Ananda', role: null, streak: null, shared: null });
  expect(mine.people.getState().me!.sharing).toEqual(sharing({ seva: true }, false));
  await mine.people.share({ isVisible: true });
  expect((await look()).shared?.items).toEqual(['seva']);
});

test('a touch that did not arrive changes nothing, and one whose answer was lost is not called a failure', async () => {
  const { mine } = await meet();
  mine.net.before = async ({ path }) => {
    if (path.includes('friend_visibility')) throw new TypeError('Network request failed');
  };
  expect(await mine.people.share({ ticks: { rounds: true } })).toBe('offline');
  // Nobody knows now what is shown, so the page has to ask again.
  expect(mine.people.getState().trouble).toBe('offline');
  let lost = false;
  mine.net.before = async () => {};
  mine.net.after = async ({ body }) => {
    if ('show_rounds' in body && !lost) {
      lost = true;
      throw new TypeError('Network request failed');
    }
  };
  expect(await mine.people.share({ ticks: { rounds: true } })).toBeNull();
  expect(lost).toBe(true);
  expect(mine.people.getState().me!.sharing.ticks.rounds).toBe(true);
});

test('says in one sentence what others see', () => {
  expect(saySharing(sharing({}))).toBe('Anyone with an account can see your name, photo, temple or city, role and mala streak.');
  expect(saySharing(sharing({ reading: true, seva: true }))).toBe('Anyone with an account can see your name, photo, temple or city, role and mala streak. They also see your reading and seva with what you did of the last 7 days.');
  expect(saySharing(sharing({ reading: true }, false))).toBe('Other people see only your name.');
  expect(sayNotChanged('offline')).toMatch(/^This was not changed\. ./);
});

test('says it in short for Settings', () => {
  expect(saySharingShort(sharing({ reading: true }, false))).toBe('Only your name');
  expect(saySharingShort(sharing({}))).toBe('Profile and mala streak');
  expect(saySharingShort(sharing({ reading: true }))).toBe('Profile, mala streak and reading');
  expect(saySharingShort(sharing({ reading: true, seva: true }))).toBe('Profile, mala streak, reading and seva');
  expect(saySharingShort(sharing({ reading: true, seva: true, rounds: true }))).toBe('Profile, mala streak and 3 more');
});

test('adds up the seven days in the words of the card', () => {
  const { days } = toShared([
    { card_date: '2026-12-29', rounds: 16, reading: [{ minutes: 60, book: null }], seva: [{ description: 'Kitchen' }], no_seva: false, wake_time: null, sleep_time: null, phone_waste_minutes: 0 },
    { card_date: '2026-12-28', rounds: 4, reading: [{ minutes: 40, book: 'A' }, { minutes: 20, book: null }], seva: [{ description: 'Garden' }, { description: 'Kitchen' }], no_seva: false, wake_time: '04:10:00', sleep_time: '21:45:00', phone_waste_minutes: 0 },
  ])!;
  expect(sayWeek('rounds', days, false)).toBe('20 rounds');
  expect(sayWeek('reading', days, false)).toBe('2 h');
  expect(sayWeek('seva', days, false)).toBe('3 tasks');
  expect(sayWeek('times', days, false)).toBe('Up at 4:10 am, slept 9:45 pm');
  expect(sayWeek('phoneWaste', days, false)).toBe('None');
  expect(sayWeek('hearing', days, false)).toBeNull();
});

test('ticked but without a card, and not ticked at all, are two things', () => {
  expect(toShared([])).toEqual({ items: [], days: [] });
  expect(toShared(undefined)).toBeNull();
  expect(toTicks({ show_rounds: false, show_reading: true, show_hearing: false, show_seva: false, show_wake_sleep: false, show_phone_waste: false })).toEqual({ ...NOTHING, reading: true });
});

test('a link to a shared part counts only with a part that exists', () => {
  expect(ITEM_NAMES.every(isItemName)).toBe(true);
  expect([undefined, '', 'sleep', 'toString', ['reading']].some(isItemName)).toBe(false);
});
