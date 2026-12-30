// src/features/devotees/__tests__/devotees-store-test.ts
// Tests for the list of devotees and their days: a devotee's and a guide's phone with the real app code, and a server with the project's real SQL.
import { createMeetings, linksOf, until } from '@/features/people/__tests__/meetings';
import { createPhone, day, testServer } from '@/features/sync/__tests__/phones';

import { NO_DEVOTEES } from '../devotees-store';

const server = testServer();

const { someone, phoneOf, link, linked } = createMeetings(server);

// A devotee whose card is on this phone, and their guide.
async function withCards() {
  const [devotee, guide] = [await someone({ name: 'Ananda' }), await someone({ name: 'Govinda', role: 'mentor' })];
  const [mine, theirs] = [await createPhone(server).signIn(devotee), await phoneOf(guide)];
  mine.others.start(devotee.id);
  await link(mine, theirs, guide);
  mine.cards.updateCard(day(5), { rounds: 16, wakeTime: '04:15', hearing: [{ minutes: 20, notes: 'On humility', link: 'https://example.com/one' }] });
  mine.cards.updateCard(day(19), { rounds: 4 });
  await mine.sync.wake();
  return { devotee, guide, mine, theirs };
}

test('a guide sees the list with the last day, and every full card, also old ones', async () => {
  const { devotee, theirs } = await withCards();
  expect(await theirs.others.devotees.load()).toBeNull();
  const [row] = theirs.others.devotees.getState().list!;
  expect(row).toEqual({ id: devotee.id, today: day(0), lastCard: day(5), streak: 0, rounds: { [day(5)]: { rounds: 16, malaGoal: 16 } } });

  expect(await theirs.others.devotees.loadWeek(devotee.id, day(6), day(0))).toBeNull();
  expect(await theirs.others.devotees.loadWeek(devotee.id, day(20), day(14))).toBeNull();
  expect(await theirs.others.devotees.loadWeek(devotee.id, day(13), day(7))).toBeNull();
  const weeks = theirs.others.devotees.getState().weeks[devotee.id];
  expect(weeks[day(6)]).toEqual([
    { date: day(5), malaGoal: 16, rounds: 16, wakeTime: '04:15', sleepTime: null, phoneWasteMinutes: null, reading: [], hearing: [{ minutes: 20, notes: 'On humility', link: 'https://example.com/one' }], seva: [], noSeva: false },
  ]);
  expect(weeks[day(20)]).toMatchObject([{ date: day(19), rounds: 4 }]);
  expect(weeks[day(13)]).toEqual([]);
});

test('nobody else gets anything', async () => {
  const { devotee } = await withCards();
  const other = await phoneOf(await someone({ name: 'Other', role: 'counsellor' }));
  await other.others.devotees.load();
  await other.others.devotees.loadWeek(devotee.id, day(6), day(0));
  expect(other.others.devotees.getState()).toEqual({ list: [], weeks: {} });
});

test('when the link has ended, the days are gone from the phone at once', async () => {
  const { devotee, mine, theirs } = await withCards();
  await theirs.others.devotees.load();
  await theirs.others.devotees.loadWeek(devotee.id, day(6), day(0));
  await mine.people.end(mine.people.getState().links![0].id);

  // The page is still open and asks for the week again.
  expect(await theirs.others.devotees.loadWeek(devotee.id, day(6), day(0))).toBeNull();
  expect(theirs.others.devotees.getState()).toEqual({ list: [], weeks: {} });
  // The links are asked for as well, so the page can say that the link has ended.
  await until(() => linksOf(theirs)[0]?.[2] === 'ended');
});

test('a devotee who is missing in a new list takes the days along', async () => {
  const { devotee, mine, theirs } = await withCards();
  await theirs.others.devotees.loadWeek(devotee.id, day(6), day(0));
  await mine.people.end(mine.people.getState().links![0].id);
  await theirs.others.devotees.load();
  expect(theirs.others.devotees.getState()).toEqual({ list: [], weeks: {} });
});

test('without internet it says so and keeps the list, and an old answer never replaces a new one', async () => {
  const { devotee, mine, theirs } = await withCards();
  await theirs.others.devotees.load();
  const { list } = theirs.others.devotees.getState();
  theirs.net.online = false;
  expect(await theirs.others.devotees.load()).toBe('offline');
  expect(await theirs.others.devotees.loadWeek(devotee.id, day(6), day(0))).toBe('offline');
  expect(theirs.others.devotees.getState()).toEqual({ list, weeks: {} });

  theirs.net.online = true;
  const waiting: (() => void)[] = [];
  theirs.net.after = () => new Promise((resolve) => void waiting.push(resolve));
  const old = [theirs.others.devotees.load(), theirs.others.devotees.loadWeek(devotee.id, day(6), day(0))];
  await until(() => waiting.length === 2);
  theirs.net.after = async () => {};
  mine.cards.updateCard(day(6), { rounds: 20 });
  await mine.sync.wake();
  await theirs.others.devotees.load();
  await theirs.others.devotees.loadWeek(devotee.id, day(6), day(0));
  waiting.forEach((letGo) => letGo());
  await Promise.all(old);
  expect(Object.keys(theirs.others.devotees.getState().list![0].rounds)).toEqual([day(6), day(5)]);
  expect(theirs.others.devotees.getState().weeks[devotee.id][day(6)]).toHaveLength(2);
});

test('the next person on this phone sees nothing, also not from an answer that comes late', async () => {
  const { devotee, theirs: phone } = await withCards();
  const next = await someone({ name: 'Next', role: 'mentor' });
  await phone.others.devotees.load();
  await phone.others.devotees.loadWeek(devotee.id, day(6), day(0));
  const waiting: (() => void)[] = [];
  phone.net.after = () => new Promise((resolve) => void waiting.push(resolve));
  const all = [phone.others.devotees.load(), phone.others.devotees.loadWeek(devotee.id, day(6), day(0))];
  await until(() => waiting.length === 2);
  phone.others.stop();
  expect(phone.others.devotees.getState()).toEqual(NO_DEVOTEES);
  phone.net.after = async () => {};
  await phone.meet(next);
  waiting.forEach((letGo) => letGo());
  await Promise.all(all);
  expect(phone.others.devotees.getState()).toEqual(NO_DEVOTEES);
});

test('nothing about a devotee is written to the phone', async () => {
  const { devotee } = await linked();
  const guide = await someone({ name: 'Keshava', role: 'mentor' });
  const phone = await createPhone(server).signIn(guide);
  phone.others.start(guide.id);
  await phone.others.devotees.load();
  const tables = phone.db.getAllSync<{ name: string }>(`SELECT name FROM sqlite_master WHERE type = 'table'`, []);
  const everything = tables.map(({ name }) => JSON.stringify(phone.db.getAllSync(`SELECT * FROM ${name}`, []))).join();
  expect(everything).not.toContain(devotee.id);
});
