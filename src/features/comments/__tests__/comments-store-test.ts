// src/features/comments/__tests__/comments-store-test.ts
// Tests for comments: a devotee and their guides with the real app code, and a server with the project's real SQL.
import { randomUUID } from 'node:crypto';

import { createMeetings, quietly, until } from '@/features/people/__tests__/meetings';
import { nameOf } from '@/features/people/rules';
import { createPhone, day, type Phone, testServer } from '@/features/sync/__tests__/phones';

import { dayKey, NO_COMMENTS } from '../comments-store';

const server = testServer();

afterEach(() => {
  jest.restoreAllMocks();
});

const { someone, phoneOf, link } = createMeetings(server);
const DAY = day(5);

async function start() {
  const [devotee, guide] = [await someone({ name: 'Ananda' }), await someone({ name: 'Govinda', role: 'counsellor' })];
  const [mine, theirs] = [await createPhone(server).signIn(devotee), await phoneOf(guide)];
  mine.others.start(devotee.id);
  await link(mine, theirs, guide);
  mine.cards.updateCard(DAY, { rounds: 16 });
  await mine.sync.wake();
  const about = { owner: devotee.id, day: DAY, guide: guide.id };
  const say = (phone: Phone, text: string, id = randomUUID(), place = about) => phone.others.comments.send({ ...place, id, text });
  const read = async (phone: Phone, owner = devotee.id) => {
    await phone.others.comments.loadDays(owner, DAY, DAY);
    return (phone.others.comments.getState().days[dayKey(owner, DAY)] ?? []).map(({ text }) => text);
  };
  const news = async (phone: Phone) => {
    await phone.others.comments.loadNews();
    return (phone.others.comments.getState().news ?? []).map((one) => one.guide);
  };
  return { devotee, guide, mine, theirs, about, say, read, news };
}

const shown = (phone: Phone, owner: string) => phone.others.comments.getState().days[dayKey(owner, DAY)] ?? [];

test('the guide writes, the devotee sees it as new, replies, and the guide sees the reply', async () => {
  const { devotee, guide, mine, theirs, say, read, news } = await start();
  expect(await say(theirs, 'Good steady week')).toBeNull();
  expect(shown(theirs, devotee.id)).toMatchObject([{ text: 'Good steady week', author: guide.id, day: DAY }]);
  // My own words are never new to me.
  expect(await news(theirs)).toEqual([]);

  expect(await news(mine)).toEqual([guide.id]);
  expect(await read(mine)).toEqual(['Good steady week']);
  mine.others.comments.markRead([shown(mine, devotee.id)[0].id]);
  expect(mine.others.comments.getState().news).toEqual([]);
  expect(await news(mine)).toEqual([]);

  expect(await say(mine, 'Thank you')).toBeNull();
  expect(await news(theirs)).toEqual([guide.id]);
  expect(await read(theirs)).toEqual(['Good steady week', 'Thank you']);
});

test('a devotee cannot begin, and nobody can write where there is no card', async () => {
  const { mine, theirs, about, say } = await start();
  expect(await say(mine, 'Hello?')).toBe('notAllowed');
  expect(await say(theirs, 'Hello?', randomUUID(), { ...about, day: day(3) })).toBe('notAllowed');
});

test('two guides of the same devotee never see each other’s words', async () => {
  const { devotee, mine, theirs, about, say, read, news } = await start();
  const keshava = await someone({ name: 'Keshava', role: 'mentor' });
  const third = await phoneOf(keshava);
  await link(mine, third, keshava);
  await say(theirs, 'From Govinda');
  expect(await read(third)).toEqual([]);
  expect(await say(third, 'From Keshava', randomUUID(), { ...about, guide: keshava.id })).toBeNull();
  expect(await say(mine, 'To Keshava', randomUUID(), { ...about, guide: keshava.id })).toBeNull();
  expect(await read(theirs)).toEqual(['From Govinda']);
  expect(await news(theirs)).toEqual([]);
  expect(await read(third)).toEqual(['From Keshava', 'To Keshava']);
  expect((await read(mine)).length).toBe(3);
  // Nobody can write in the name of another guide.
  expect(await say(third, 'As Govinda')).toBe('notAllowed');
  expect(shown(mine, devotee.id)).toHaveLength(3);
});

describe('when the connection breaks', () => {
  test('a second try counts as sent, also when the comments cannot be fetched again', async () => {
    const { theirs, say, read } = await start();
    const id = randomUUID();
    await say(theirs, 'Once', id);
    theirs.net.before = async ({ path, body }) => {
      if (path.endsWith('/comments') && !('body' in body)) throw new TypeError('Network request failed');
    };
    expect(await say(theirs, 'Once', id)).toBeNull();
    theirs.net.before = async () => {};
    expect(await read(theirs)).toEqual(['Once']);
  });

  test('a comment that arrived is not called a failure, and sending again never doubles it', async () => {
    const { theirs, say, read } = await start();
    theirs.net.after = async ({ path }) => {
      if (path.endsWith('/comments')) throw new TypeError('Network request failed');
    };
    const id = randomUUID();
    // Neither the answer nor the look afterwards comes through.
    expect(await say(theirs, 'Once', id)).toBe('offline');
    theirs.net.after = async () => {};
    expect(await say(theirs, 'Once', id)).toBeNull();
    expect(await read(theirs)).toEqual(['Once']);
  });

  test('only the answer is lost, and the look afterwards finds the comment', async () => {
    const { theirs, say, read } = await start();
    let lost = 0;
    theirs.net.after = async ({ path, body }) => {
      if (path.endsWith('/comments') && 'body' in body && ++lost) throw new TypeError('Network request failed');
    };
    expect(await say(theirs, 'Arrived')).toBeNull();
    expect(lost).toBe(1);
    expect(await read(theirs)).toEqual(['Arrived']);
  });

  test('a comment that was sent shows up, also when the comments cannot be fetched again', async () => {
    const { devotee, theirs, say } = await start();
    await say(theirs, 'First');
    theirs.net.before = async ({ path, body }) => {
      if (path.endsWith('/comments') && !('body' in body)) throw new TypeError('Network request failed');
    };
    expect(await say(theirs, 'Second')).toBeNull();
    expect(shown(theirs, devotee.id).map(({ text }) => text)).toEqual(['First', 'Second']);
  });

  test('a read mark that could not be sent is sent later, and the comment stays read here', async () => {
    const { devotee, mine, theirs, say, read, news } = await start();
    await say(theirs, 'Hello');
    await read(mine);
    await news(mine);
    mine.net.online = false;
    mine.others.comments.markRead([shown(mine, devotee.id)[0].id]);
    expect(await mine.others.comments.loadNews()).toBe('offline');
    mine.net.online = true;
    expect(await news(mine)).toEqual([]);
    expect(await server.sql('select reader_id from public.comment_reads where reader_id = $1', [devotee.id])).toHaveLength(1);
  });
});

test('the devotee may delete every comment on their card, and then can no longer reply', async () => {
  const { devotee, mine, theirs, say, read } = await start();
  await say(theirs, 'One');
  await say(mine, 'Two');
  await read(mine);
  await read(theirs);
  // The guide cannot delete the words of the devotee. Nothing happens, and the fresh comments show it.
  const reply = shown(theirs, devotee.id)[1];
  await theirs.others.comments.remove(reply);
  expect(shown(theirs, devotee.id).map(({ text }) => text)).toEqual(['One', 'Two']);
  expect(await mine.others.comments.remove(shown(mine, devotee.id)[0])).toBeNull();
  expect(shown(mine, devotee.id).map(({ text }) => text)).toEqual(['Two']);
  expect(await say(mine, 'Three')).toBe('notAllowed');
  expect(await read(theirs)).toEqual(['Two']);
});

test('after the end the guide sees nothing, and the devotee still reads but cannot reply', async () => {
  const { devotee, guide, mine, theirs, say, read, news } = await start();
  await say(theirs, 'Before the end');
  await say(mine, 'A reply');
  await theirs.others.devotees.load();
  await read(theirs);
  await news(theirs);
  const { id } = mine.people.getState().links![0];
  expect(await mine.people.end(id)).toBeNull();

  // The guide's page is still open.
  expect(await say(theirs, 'After the end')).toBe('notAllowed');
  expect(shown(theirs, devotee.id)).toEqual([]);
  await theirs.others.devotees.load();
  expect(theirs.others.comments.getState()).toMatchObject({ news: [], days: {} });

  expect(await read(mine)).toEqual(['Before the end', 'A reply']);
  expect(await say(mine, 'After the end')).toBe('notAllowed');
  // The devotee ended it, so no link tells the name any more. It is there all the same.
  expect(mine.people.getState().links).toEqual([]);
  expect(nameOf(mine.people.getState(), guide.id)).toBe('Govinda');
});

test('the page of an own day learns that the guide has ended the link', async () => {
  const { devotee, mine, theirs, say } = await start();
  const isActive = () => mine.people.getState().links!.some(({ status }) => status === 'active');
  await say(theirs, 'Very good');
  await theirs.people.end(theirs.people.getState().links![0].id);
  expect(isActive()).toBe(true);
  await mine.others.loadOwnDay(devotee.id, DAY);
  await until(() => !isActive());
});

test('the name of an earlier guide is fetched before their comments show', async () => {
  const { devotee, guide, mine, theirs, say } = await start();
  await say(theirs, 'Long ago');
  await mine.people.end(mine.people.getState().links![0].id);
  const phone = await phoneOf(devotee);
  phone.net.before = async ({ path }) => {
    if (path.endsWith('friend_profile')) throw new TypeError('Network request failed');
  };
  expect(await phone.others.comments.loadDays(devotee.id, DAY, DAY)).toBe('offline');
  expect(shown(phone, devotee.id)).toEqual([]);
  phone.net.before = async () => {};
  expect(await phone.others.comments.loadDays(devotee.id, DAY, DAY)).toBeNull();
  expect(shown(phone, devotee.id)).toHaveLength(1);
  expect(nameOf(phone.people.getState(), guide.id)).toBe('Govinda');
});

test('an older answer never replaces a newer one', async () => {
  const { devotee, mine, theirs, say, read } = await start();
  await say(theirs, 'One');
  let letGo = () => {};
  mine.net.after = () => new Promise((resolve) => (letGo = () => resolve()));
  const old = mine.others.comments.loadDays(devotee.id, DAY, DAY);
  await until(() => mine.net.requests.at(-1) === 'comments');
  await new Promise((resolve) => setTimeout(resolve, 50));
  const letOldGo = letGo;
  mine.net.after = async () => {};
  await say(theirs, 'Two');
  expect(await read(mine)).toEqual(['One', 'Two']);
  letOldGo();
  await old;
  expect(shown(mine, devotee.id)).toHaveLength(2);
});

test('a comment that is read while the news are on their way stays read', async () => {
  const { devotee, mine, theirs, say, read } = await start();
  await say(theirs, 'Hello');
  await read(mine);
  let letGo = () => {};
  mine.net.after = ({ path }) => (path.endsWith('/new_comments') ? new Promise((resolve) => void (letGo = resolve)) : Promise.resolve());
  const asked = mine.others.comments.loadNews();
  await until(() => letGo.length === 1);
  mine.others.comments.markRead([shown(mine, devotee.id)[0].id]);
  letGo();
  await asked;
  expect(mine.others.comments.getState().news).toEqual([]);
});

test('a refusal asks for the links again, so the page can say that the link has ended', async () => {
  const { mine, theirs, say } = await start();
  await theirs.people.load();
  await mine.people.end(mine.people.getState().links![0].id);
  expect(theirs.people.getState().links![0].status).toBe('active');
  expect(await say(theirs, 'After the end')).toBe('notAllowed');
  await until(() => theirs.people.getState().links![0]?.status === 'ended');
});

test('a late answer does not bring back somebody who is no longer my devotee', async () => {
  const { devotee, theirs, say } = await start();
  await say(theirs, 'Hello');
  const waiting: (() => void)[] = [];
  theirs.net.after = () => new Promise((resolve) => void waiting.push(resolve));
  const asked = [theirs.others.comments.loadDays(devotee.id, day(6), DAY), theirs.others.devotees.loadWeek(devotee.id, day(6), day(0))];
  await until(() => waiting.length === 2);
  theirs.net.after = async () => {};
  await server.sql(`update public.mentor_links set status = 'ended', closed_at = now() where devotee_id = $1`, [devotee.id]);
  await theirs.others.devotees.loadWeek(devotee.id, day(13), day(7));
  waiting.forEach((letGo) => letGo());
  await Promise.all(asked);
  expect(theirs.others.comments.getState().days).toEqual({});
  expect(theirs.others.devotees.getState().weeks).toEqual({});
});

test('the next person on this phone sees nothing, also not from an answer that comes late', async () => {
  const log = quietly();
  const { devotee, mine: phone, theirs, say } = await start();
  await say(theirs, 'Secret');
  const next = await someone({ name: 'Next' });
  const waiting: (() => void)[] = [];
  phone.net.after = () => new Promise((resolve) => void waiting.push(resolve));
  const all = [phone.others.comments.loadNews(), phone.others.comments.loadDays(devotee.id, DAY, DAY), say(phone, 'A reply')];
  await until(() => waiting.length >= 3);
  phone.signOut(devotee);
  expect(phone.others.comments.getState()).toEqual(NO_COMMENTS);
  phone.net.after = async () => {};
  await phone.meet(next);
  await until(() => phone.others.comments.getState().news !== null);
  waiting.forEach((letGo) => letGo());
  await Promise.all(all);
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(phone.others.comments.getState()).toEqual({ account: next.id, news: [], days: {} });
  log.mockRestore();
});
