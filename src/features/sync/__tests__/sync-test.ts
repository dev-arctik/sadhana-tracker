// src/features/sync/__tests__/sync-test.ts
// Tests for sending and fetching: each promise of the plan with the real SQL of the server and the real tables of the phone.
import { createPhone, day, newPerson, type StandInServer, startServer } from './phones';
import { createSync, NOTHING_LEFT } from '../sync';
import { SyncProblem, type SyncServer } from '../sync-server';
import type { SyncStore } from '../sync-store';

let server: StandInServer;
const started: { sync: { stop: () => void } }[] = [];
beforeAll(() => {
  server = startServer();
});
afterEach(() => started.splice(0).forEach(({ sync }) => sync.stop()));
afterAll(() => server.stop());

const TODAY = day(5);
const BEFORE = day(6);

function phoneOn(date = TODAY) {
  const phone = createPhone(server, date);
  started.push(phone);
  return phone;
}

const rows = (id: string, columns = 'card_date::text as date, rounds, mala_goal as goal') =>
  server.sql<Record<string, unknown>>(`select ${columns} from public.daily_cards where owner_id = $1 order by card_date`, [id]);

// The server says what it refuses. That is expected here.
function quietly() {
  return jest.spyOn(console, 'error').mockImplementation(() => {});
}

test('cards made without internet reach the server afterwards, the goal first', async () => {
  const person = await newPerson(server);
  const phone = await phoneOn().signIn(person);
  phone.net.online = false;
  phone.cards.updateCard(BEFORE, { rounds: 16, wakeTime: '04:30', sleepTime: '21:45', seva: [{ description: 'Kitchen', minutes: null }] });
  phone.cards.setGoal(8);
  phone.cards.updateCard(TODAY, { rounds: 9 });
  expect(await phone.sync.wake()).toBe('offline');
  expect(phone.sync.getState()).toMatchObject({ waiting: 2, late: true, wrongDate: false });
  expect(await rows(person.id)).toEqual([]);

  phone.net.online = true;
  phone.net.requests.length = 0;
  expect(await phone.sync.wake()).toBeNull();
  expect(phone.net.requests).toEqual(['mala_goals', 'set_mala_goal', 'save_card', 'save_card', 'my_cards', 'my_cards']);
  expect(await rows(person.id)).toEqual([{ date: BEFORE, rounds: 16, goal: 16 }, { date: TODAY, rounds: 9, goal: 8 }]);
  expect(phone.sync.getState()).toMatchObject({ waiting: 0, late: false });

  const second = await phoneOn().signIn(person);
  expect(second.days()).toEqual(phone.days());
  expect(second.cards.getCard(BEFORE)).toMatchObject({ wakeTime: '04:30', sleepTime: '21:45', malaGoal: 16 });
  expect(second.goals()).toEqual(phone.goals());
});

test('of two edits of one day the later whole card wins on both phones, and only the other phone hears about it', async () => {
  const person = await newPerson(server);
  const [first, second] = [await phoneOn().signIn(person), await phoneOn().signIn(person)];
  first.cards.updateCard(TODAY, { rounds: 5, phoneWasteMinutes: 10 });
  second.clock.now = new Date(second.clock.now.getTime() + 60_000);
  second.cards.updateCard(TODAY, { rounds: 7 });
  await second.sync.wake();
  // A fetch leaves an edit alone that still has to be sent.
  first.net.before = async ({ path }) => {
    if (path.endsWith('save_card')) expect(first.cards.getCard(TODAY).rounds).toBe(5);
  };
  await first.sync.wake();
  await second.sync.wake();
  for (const phone of [first, second]) expect(phone.cards.getCard(TODAY)).toMatchObject({ rounds: 7, phoneWasteMinutes: null });
  expect(first.cards.getNotice(TODAY)).toBe('replaced');
  expect(second.cards.getNotice(TODAY)).toBeNull();
  first.cards.closeNotice(TODAY);
  expect(first.cards.getNotice(TODAY)).toBeNull();
});

test('an unsent edit stays when a newer card is fetched before it could be sent', async () => {
  const person = await newPerson(server);
  const [first, second] = [await phoneOn().signIn(person), await phoneOn().signIn(person)];
  second.cards.updateCard(BEFORE, { rounds: 7 });
  await second.sync.wake();
  // The edit comes while the cards are being fetched.
  first.net.before = async ({ path }) => {
    if (path.endsWith('my_cards') && first.cards.getCard(BEFORE).rounds === null) first.cards.updateCard(BEFORE, { rounds: 3 });
  };
  await first.sync.wake();
  expect(first.cards.getCard(BEFORE).rounds).toBe(3);
  expect(first.sync.getState().waiting).toBe(1);
});

test('a phone with a slow clock can still correct a card it has seen', async () => {
  const person = await newPerson(server);
  const first = await phoneOn().signIn(person);
  first.cards.updateCard(BEFORE, { rounds: 7 });
  await first.sync.wake();
  const slow = await phoneOn(BEFORE).signIn(person);
  slow.cards.updateCard(BEFORE, { rounds: 8 });
  await slow.sync.wake();
  await first.sync.wake();
  expect(first.cards.getCard(BEFORE).rounds).toBe(8);
});

test('an edit made while its card is on the way is sent again', async () => {
  const person = await newPerson(server);
  const phone = await phoneOn().signIn(person);
  phone.cards.updateCard(TODAY, { rounds: 1 });
  phone.net.after = async ({ path }) => {
    if (path.endsWith('save_card') && phone.cards.getCard(TODAY).rounds === 1) phone.cards.updateCard(TODAY, { rounds: 2 });
  };
  await phone.sync.wake();
  expect(phone.cards.getCard(TODAY).rounds).toBe(2);
  expect(phone.sync.getState().waiting).toBe(1);
  await phone.sync.wake();
  expect(await rows(person.id)).toMatchObject([{ rounds: 2 }]);
});

test('a goal changed while the one before is on the way is sent again', async () => {
  const person = await newPerson(server);
  const phone = await phoneOn().signIn(person);
  phone.cards.updateCard(TODAY, { rounds: 5 });
  phone.cards.setGoal(4);
  phone.net.after = async ({ path }) => {
    if (path.endsWith('set_mala_goal') && phone.cards.getGoal(TODAY) === 4) phone.cards.setGoal(6);
  };
  await phone.sync.wake();
  expect(phone.cards.getCard(TODAY).malaGoal).toBe(6);
  expect(await rows(person.id)).toMatchObject([{ goal: 6 }]);
});

test.each(['save_card', 'my_cards'])('a goal chosen during %s is not replaced by the one before', async (moment) => {
  const person = await newPerson(server);
  const phone = await phoneOn().signIn(person);
  phone.cards.updateCard(TODAY, { rounds: 5 });
  phone.net.after = async ({ path }) => {
    if (path.endsWith(moment) && phone.cards.getGoal(TODAY) === 16) phone.cards.setGoal(6);
  };
  await phone.sync.wake();
  expect(phone.cards.getCard(TODAY).malaGoal).toBe(6);
  await phone.sync.wake();
  expect(phone.cards.getCard(TODAY).malaGoal).toBe(6);
  expect(await rows(person.id)).toMatchObject([{ goal: 6 }]);
});

test('when the answer is lost, the card is sent again and nothing changes', async () => {
  const person = await newPerson(server);
  const phone = await phoneOn().signIn(person);
  phone.cards.updateCard(TODAY, { rounds: 5 });
  phone.net.after = async ({ path }) => {
    if (path.endsWith('save_card')) phone.net.online = false;
  };
  expect(await phone.sync.wake()).toBe('offline');
  expect(phone.sync.getState().waiting).toBe(1);
  phone.net.online = true;
  phone.net.after = async () => {};
  expect(await phone.sync.wake()).toBeNull();
  expect(phone.cards.getNotice(TODAY)).toBeNull();
  expect(await rows(person.id)).toMatchObject([{ rounds: 5 }]);
});

test('a card that the server refuses is shown, does not stop the others and is not tried again until it is changed', async () => {
  const log = quietly();
  const person = await newPerson(server);
  const phone = await phoneOn().signIn(person);
  phone.cards.updateCard(BEFORE, { reading: [{ minutes: 5, book: 'ab' }] });
  // The phone's own table refuses a title this long, so its checks are off for a moment. The two sides could differ after a later update.
  phone.db.execSync('PRAGMA ignore_check_constraints = ON');
  phone.db.runSync("UPDATE reading_entries SET book = printf('%.5000c', 'x')", []);
  phone.cards.refresh();
  phone.cards.updateCard(TODAY, { rounds: 5 });
  expect(await phone.sync.wake()).toBeNull();
  expect(await rows(person.id)).toMatchObject([{ date: TODAY }]);
  expect(phone.cards.getNotice(BEFORE)).toBe('refused');
  expect(phone.sync.getState()).toMatchObject({ waiting: 0, refused: BEFORE });
  phone.net.requests.length = 0;
  await phone.sync.wake();
  expect(phone.net.requests).not.toContain('save_card');
  expect(await phone.sync.finish(1000)).toEqual({ days: [BEFORE], goal: null, ready: { cards: 1, goals: 0 }, offline: false });

  phone.cards.updateCard(BEFORE, { reading: [{ minutes: 5, book: 'ab' }] });
  await phone.sync.wake();
  expect(phone.cards.getNotice(BEFORE)).toBeNull();
  expect(phone.sync.getState().refused).toBeNull();
  expect(await rows(person.id)).toHaveLength(2);
  log.mockRestore();
});

test('a phone whose clock is behind still sends when its session has run out', async () => {
  const person = await newPerson(server);
  const phone = await phoneOn().signIn(person);
  // The server's clock is three hours ahead of the phone from now on, so the phone thinks that its session is still good.
  await server.ask('wait', { hours: 3 });
  phone.cards.updateCard(TODAY, { rounds: 5 });
  phone.net.requests.length = 0;
  expect(await phone.sync.wake()).toBeNull();
  expect(await rows(person.id)).toMatchObject([{ rounds: 5 }]);
  // Renewed once for all requests.
  expect(phone.net.requests.filter((path) => path === 'token')).toHaveLength(1);
});

test('a refused request is never repeated in the name of somebody else', async () => {
  const log = quietly();
  const ananda = await newPerson(server);
  const phone = await phoneOn().signIn(ananda);
  await server.ask('wait', { hours: 3 });
  phone.cards.updateCard(TODAY, { rounds: 5 });
  const govinda = await newPerson(server);
  phone.net.after = async ({ path }) => {
    if (path.endsWith('mala_goals')) phone.changeSession(govinda);
  };
  phone.net.requests.length = 0;
  expect(await phone.sync.wake()).toBe('later');
  expect(phone.net.requests).toEqual(['mala_goals']);
  for (const { id } of [ananda, govinda]) expect(await rows(id)).toEqual([]);
  log.mockRestore();
});

test('a server with a problem of its own does not mark any card', async () => {
  const log = quietly();
  const phone = await phoneOn().signIn(await newPerson(server));
  phone.cards.updateCard(TODAY, { rounds: 5 });
  phone.net.status = 503;
  expect(await phone.sync.wake()).toBe('later');
  expect(phone.cards.getNotice(TODAY)).toBeNull();
  expect(phone.sync.getState().waiting).toBe(1);
  log.mockRestore();
});

test('cards go only to their own account, even when another one is signed in by then', async () => {
  const log = quietly();
  const [ananda, govinda] = [await newPerson(server), await newPerson(server)];
  const phone = await phoneOn().signIn(ananda);
  phone.cards.updateCard(TODAY, { rounds: 5 });
  phone.changeSession(govinda);
  expect(await phone.sync.wake()).toBe('later');
  expect([...(await rows(ananda.id)), ...(await rows(govinda.id))]).toEqual([]);
  // Also when the change comes between two requests.
  phone.changeSession(ananda);
  phone.net.after = async ({ path }) => {
    if (path.endsWith('mala_goals')) phone.changeSession(govinda);
  };
  expect(await phone.sync.wake()).toBe('later');
  expect(await rows(govinda.id)).toEqual([]);
  expect(phone.sync.getState().waiting).toBe(1);
  log.mockRestore();
});

test.each(['goals', 'my_cards', 'save_card'])('after signing out during %s nothing more is written', async (moment) => {
  const person = await newPerson(server);
  const other = await phoneOn().signIn(person);
  other.cards.updateCard(BEFORE, { rounds: 7 });
  other.cards.setGoal(9);
  await other.sync.wake();
  const phone = await phoneOn().signIn(await newPerson(server));
  const { owner } = phone.cards;
  phone.cards.updateCard(TODAY, { rounds: 5 });
  const all = () => JSON.stringify([phone.db.getAllSync('SELECT * FROM owners', []), phone.db.getAllSync('SELECT * FROM daily_cards', []), phone.db.getAllSync('SELECT * FROM mala_goals', [])]);
  let before = '';
  phone.net.after = async ({ path }) => {
    if (before || !path.endsWith(moment)) return;
    phone.sync.stop();
    before = all();
  };
  await phone.sync.wake();
  expect(before).toContain(owner);
  expect(all()).toBe(before);
  // The next account on this phone gets its own cards and nothing else.
  await phone.signIn(person);
  expect(phone.days()).toMatchObject([{ date: BEFORE, rounds: 7 }]);
  expect(phone.cards.owner).not.toBe(owner);
});

test('cards from before the sign-in keep their goal, also on the server and on the next phone', async () => {
  const person = await newPerson(server, 4);
  const phone = phoneOn();
  const local = phone.owners.local();
  phone.db.runSync("INSERT INTO daily_cards (owner_id, card_date, mala_goal, rounds, edited_at) VALUES (?, ?, 16, 5, '2026-01-01T00:00:00.000Z')", [local, BEFORE]);
  await phone.signIn(person);
  expect(phone.cards.owner).toBe(local);
  await phone.sync.wake();
  expect(phone.cards.getCard(BEFORE)).toMatchObject({ rounds: 5, malaGoal: 16 });
  expect(await rows(person.id)).toEqual([{ date: BEFORE, rounds: 5, goal: 16 }]);
  expect((await phoneOn().signIn(person)).cards.getCard(BEFORE).malaGoal).toBe(16);
  // A goal chosen elsewhere for a later day leaves it alone.
  const other = await phoneOn().signIn(person);
  other.cards.setGoal(7);
  await other.sync.wake();
  await phone.sync.wake();
  expect(phone.cards.getCard(BEFORE).malaGoal).toBe(16);
  expect(phone.cards.getCard(TODAY).malaGoal).toBe(7);
});

test('a goal that is gone on the server goes on the phone too, with its days', async () => {
  const person = await newPerson(server);
  const phone = await phoneOn().signIn(person);
  phone.cards.updateCard(TODAY, { rounds: 5 });
  phone.cards.setGoal(4);
  await phone.sync.wake();
  await server.sql('delete from public.mala_goals where owner_id = $1 and goal = 4', [person.id]);
  await phone.sync.wake();
  expect(phone.goals()).toMatchObject([{ goal: 16 }]);
  phone.cards.updateCard(BEFORE, { rounds: 1 });
  expect(phone.cards.getCard(BEFORE).malaGoal).toBe(16);
});

test('a goal that arrives late counts only until the next one', async () => {
  const person = await newPerson(server);
  const [first, second] = [await phoneOn(BEFORE).signIn(person), await phoneOn(TODAY).signIn(person)];
  first.net.online = false;
  first.cards.updateCard(BEFORE, { rounds: 5 });
  first.cards.setGoal(4);
  second.cards.updateCard(TODAY, { rounds: 6 });
  second.cards.setGoal(7);
  await second.sync.wake();
  first.net.online = true;
  await first.sync.wake();
  await second.sync.wake();
  for (const phone of [first, second]) expect(phone.days()).toMatchObject([{ date: BEFORE, malaGoal: 4 }, { date: TODAY, malaGoal: 7 }]);
  expect(await rows(person.id)).toMatchObject([{ goal: 4 }, { goal: 7 }]);
});

test('an empty answer never removes the goals of the phone', async () => {
  const person = await newPerson(server);
  const phone = await phoneOn().signIn(person);
  await server.sql('delete from public.mala_goals where owner_id = $1', [person.id]);
  expect(await phone.sync.wake()).toBe('later');
  expect(phone.goals()).toMatchObject([{ goal: 16 }]);
});

test('signing out also waits for an edit made while others were being sent', async () => {
  const person = await newPerson(server);
  const phone = await phoneOn().signIn(person);
  phone.cards.updateCard(TODAY, { rounds: 1 });
  phone.net.before = async ({ path }) => {
    if (path.endsWith('my_cards') && phone.cards.getCard(TODAY).rounds === 1) phone.cards.updateCard(TODAY, { rounds: 2 });
  };
  expect(await phone.sync.finish(5000)).toEqual(NOTHING_LEFT);
  expect(await rows(person.id)).toMatchObject([{ rounds: 2 }]);
});

test('a save that ended late on the server is still fetched', async () => {
  const person = await newPerson(server);
  const [first, second] = [await phoneOn().signIn(person), await phoneOn().signIn(person)];
  first.cards.updateCard(BEFORE, { rounds: 7 });
  await first.sync.wake();
  await second.sync.wake();
  // It began three minutes before the card above was fetched, and appears only now.
  await server.sql("insert into public.daily_cards (owner_id, card_date, mala_goal, rounds, edited_at, updated_at) values ($1, $2, 16, 3, now(), now() - interval '3 minutes')", [person.id, day(9)]);
  await second.sync.wake();
  expect(second.cards.getCard(day(9)).rounds).toBe(3);
});

test('a new phone gets years of cards before the first one is shown', async () => {
  const person = await newPerson(server);
  await server.sql("insert into public.daily_cards (owner_id, card_date, mala_goal, rounds, edited_at) select $1, date '2024-01-01' + n, 16, 16, now() from generate_series(1, 450) n", [person.id]);
  const phone = phoneOn();
  phone.changeSession(person);
  expect((await phone.account.loadAccount(person.id))!.cards).toHaveLength(450);
  await phone.signIn(person);
  expect(phone.days()).toHaveLength(450);
  phone.net.requests.length = 0;
  await server.sql("update public.daily_cards set updated_at = now() - interval '1 hour' where owner_id = $1", [person.id]);
  await phone.sync.wake();
  expect(phone.net.requests).toEqual(['mala_goals', 'my_cards']);
});

test('without internet a known account cannot be opened half on a new phone', async () => {
  const person = await newPerson(server);
  const phone = phoneOn();
  phone.changeSession(person);
  phone.net.after = async ({ path }) => {
    if (path.endsWith('mala_goals')) phone.net.online = false;
  };
  await expect(phone.account.loadAccount(person.id)).rejects.toThrow('There is no internet');
  expect(phone.owners.find(person.id)).toBeNull();
});

test('with a date that is ahead the person is told, and older cards still go', async () => {
  const person = await newPerson(server);
  const phone = await phoneOn(day(-9)).signIn(person);
  phone.cards.updateCard(BEFORE, { rounds: 5 });
  phone.cards.updateCard(day(-9), { rounds: 6 });
  phone.cards.setGoal(4);
  expect(await phone.sync.wake()).toBe('wrongDate');
  expect(phone.sync.getState().wrongDate).toBe(true);
  expect(await rows(person.id)).toMatchObject([{ date: BEFORE }]);
  // With the right date nothing is wrong any more, and what was filled in for later waits for its day.
  phone.clock.now = new Date(phone.clock.now.getTime() - 14 * 24 * 60 * 60 * 1000);
  expect(await phone.sync.wake()).toBeNull();
  expect(phone.sync.getState()).toMatchObject({ waiting: 0, wrongDate: false });
  expect(await phone.sync.finish(1000)).toEqual({ days: [day(-9)], goal: 4, ready: { cards: 0, goals: 0 }, offline: false });
});

test('a goal that can never be stored is dropped, and the goal of the server counts', async () => {
  const log = quietly();
  const phone = await phoneOn('1999-06-01').signIn(await newPerson(server));
  phone.cards.setGoal(4);
  phone.clock.now = new Date(`${TODAY}T12:00:00`);
  expect(await phone.sync.wake()).toBeNull();
  expect(phone.goals()).toMatchObject([{ goal: 16 }]);
  phone.net.requests.length = 0;
  await phone.sync.wake();
  expect(phone.net.requests).not.toContain('set_mala_goal');
  log.mockRestore();
});

test('before signing out the last cards are sent, and only for as long as a person can wait', async () => {
  const person = await newPerson(server);
  const phone = await phoneOn().signIn(person);
  phone.cards.updateCard(TODAY, { rounds: 5 });
  phone.net.online = false;
  expect(await phone.sync.finish(1000)).toEqual({ days: [TODAY], goal: null, ready: { cards: 1, goals: 0 }, offline: true });
  phone.net.online = true;
  phone.net.before = () => new Promise(() => {});
  expect(await phone.sync.finish(50)).toEqual({ days: [TODAY], goal: null, ready: { cards: 1, goals: 0 }, offline: false });
  // Another try does not hang on the one that got stuck.
  const fresh = await phoneOn().signIn(person);
  fresh.cards.updateCard(TODAY, { rounds: 6 });
  expect(await fresh.sync.finish(5000)).toEqual(NOTHING_LEFT);
  expect(await rows(person.id)).toMatchObject([{ rounds: 6 }]);
});

test('signing out takes only the sent cards of this account off the phone', async () => {
  const [ananda, govinda] = [await newPerson(server), await newPerson(server)];
  const phone = await phoneOn().signIn(ananda);
  phone.cards.updateCard(TODAY, { rounds: 5 });
  await phone.signIn(govinda);
  phone.cards.updateCard(TODAY, { rounds: 6 });
  await phone.sync.wake();
  phone.signOut(govinda);
  expect(phone.owners.find(govinda.id)).toBeNull();
  expect(phone.db.getAllSync('SELECT rounds FROM daily_cards', [])).toEqual([{ rounds: 5 }]);
  expect(phone.db.getAllSync('SELECT count(*) AS n FROM owners', [])).toEqual([{ n: 1 }]);
  expect((await phone.signIn(govinda)).cards.getCard(TODAY).rounds).toBe(6);
  expect((await phone.signIn(ananda)).cards.getCard(TODAY).rounds).toBe(5);
});

test('what was not sent before signing out stays hidden and is sent when the same person comes back', async () => {
  const [ananda, govinda] = [await newPerson(server), await newPerson(server)];
  const phone = await phoneOn().signIn(ananda);
  phone.cards.updateCard(BEFORE, { rounds: 3 });
  phone.cards.updateCard(day(9), { rounds: 9 });
  await phone.sync.wake();
  phone.net.online = false;
  phone.cards.updateCard(TODAY, { rounds: 5 });
  phone.cards.updateCard(day(9), { rounds: 10 });
  phone.cards.setGoal(4);
  phone.db.runSync("INSERT INTO drafts (owner_id, path, title, content) VALUES (?, '/goal', 'Goal', '7')", [phone.cards.owner]);
  phone.signOut(ananda);
  expect(phone.db.getAllSync('SELECT card_date AS date FROM daily_cards ORDER BY card_date', [])).toEqual([{ date: day(9) }, { date: TODAY }]);
  phone.net.online = true;

  // Somebody else uses the phone, and another phone changes a day that was taken off this one.
  await phone.signIn(govinda);
  expect(phone.days()).toEqual([]);
  expect(phone.goals()).toMatchObject([{ goal: 16 }]);
  phone.signOut(govinda);
  expect(await rows(govinda.id)).toEqual([]);
  const other = await phoneOn().signIn(ananda);
  other.cards.updateCard(BEFORE, { rounds: 8 });
  await other.sync.wake();

  // Not known any more, so the cards are not opened before the server has given everything.
  expect(phone.owners.find(ananda.id)).toBeNull();
  await phone.signIn(ananda);
  const right = [{ date: day(9), rounds: 10, goal: 16 }, { date: BEFORE, rounds: 8, goal: 16 }, { date: TODAY, rounds: 5, goal: 4 }];
  expect(phone.days().map(({ date, rounds, malaGoal }) => ({ date, rounds, goal: malaGoal }))).toEqual(right);
  expect(await rows(ananda.id)).toEqual(right);
  expect(phone.sync.left()).toEqual(NOTHING_LEFT);
  expect(phone.db.getAllSync('SELECT content FROM drafts', [])).toEqual([{ content: '7' }]);
});

test('a goal or a form alone is kept over a sign-out too', async () => {
  const [ananda, govinda] = [await newPerson(server), await newPerson(server)];
  const phone = await phoneOn().signIn(ananda);
  phone.net.online = false;
  phone.cards.setGoal(4);
  phone.signOut(ananda);
  phone.net.online = true;
  await phone.signIn(govinda);
  phone.db.runSync("INSERT INTO drafts (owner_id, path, title, content) VALUES (?, '/goal', 'Goal', '7')", [phone.cards.owner]);
  phone.signOut(govinda);
  expect((await phone.signIn(ananda)).cards.getGoal(TODAY)).toBe(4);
  expect(await server.sql('select goal from public.mala_goals where owner_id = $1 order by starts_on', [ananda.id])).toEqual([{ goal: 16 }, { goal: 4 }]);
  expect(phone.db.getAllSync('SELECT content FROM drafts', [])).toEqual([{ content: '7' }]);
});

test('a card kept over a sign-out gets the goal that was chosen on another phone meanwhile', async () => {
  const person = await newPerson(server);
  const [phone, other] = [await phoneOn().signIn(person), await phoneOn().signIn(person)];
  phone.cards.updateCard(TODAY, { rounds: 5 });
  phone.signOut(person);
  other.cards.setGoal(4);
  await other.sync.wake();
  await phone.signIn(person);
  expect(phone.cards.getCard(TODAY)).toMatchObject({ rounds: 5, malaGoal: 4 });
  expect(await rows(person.id)).toEqual([{ date: TODAY, rounds: 5, goal: 4 }]);
});

test('after a change of the goals all cards are fetched again, because one of them may have a goal of its own', async () => {
  const person = await newPerson(server);
  const [first, second, third] = [await phoneOn().signIn(person), await phoneOn().signIn(person), phoneOn()];
  // The third phone has a card from before the sign-in, with a goal of its own.
  third.db.runSync("INSERT INTO daily_cards (owner_id, card_date, mala_goal, rounds, edited_at) VALUES (?, ?, 10, 5, '2026-01-01T00:00:00.000Z')", [third.owners.local(), TODAY]);
  // The second phone hears of the goal only after it has fetched the card.
  second.net.before = async ({ path }) => {
    if (!path.endsWith('my_cards')) return;
    second.net.before = async () => {};
    first.cards.setGoal(20);
    await first.sync.wake();
    await third.signIn(person);
  };
  await second.sync.wake();
  expect(second.cards.getCard(TODAY).malaGoal).toBe(10);
  // So long ago that a normal fetch does not look at the card again.
  await server.sql("update public.daily_cards set updated_at = updated_at - interval '1 hour' where owner_id = $1", [person.id]);
  await second.sync.wake();
  expect(second.goals()).toMatchObject([{ goal: 16 }, { goal: 20 }]);
  expect(await rows(person.id)).toMatchObject([{ goal: 10 }]);
  expect(second.cards.getCard(TODAY).malaGoal).toBe(10);
});

test('goals are removed only after a complete answer', async () => {
  const log = quietly();
  const person = await newPerson(server);
  const phone = await phoneOn().signIn(person);
  // More goals than the server puts into one answer.
  await server.sql("insert into public.mala_goals (owner_id, starts_on, goal) select $1, date '2010-01-01' + n, 1 + n % 50 from generate_series(1, 1500) n", [person.id]);
  await phone.sync.wake();
  expect(phone.goals()).toHaveLength(1501);
  phone.net.status = 500;
  expect(await phone.sync.wake()).toBe('later');
  expect(phone.goals()).toHaveLength(1501);
  phone.net.status = 0;
  // The connection breaks after the first part.
  let parts = 0;
  phone.net.before = async ({ path }) => {
    if (path.endsWith('mala_goals') && ++parts === 2) throw new TypeError('Network request failed');
  };
  expect(await phone.sync.wake()).toBe('offline');
  expect(phone.goals()).toHaveLength(1501);
  log.mockRestore();
});

test('the server hears of a new time zone once, and an unknown one stops nothing', async () => {
  const log = quietly();
  const person = await newPerson(server);
  const zone = async () => (await server.sql<{ time_zone: string }>('select time_zone from public.profiles where id = $1', [person.id]))[0].time_zone;
  const phone = await phoneOn().signIn(person);
  const asked = () => phone.net.requests.filter((path) => path === 'profiles').length;
  phone.clock.timeZone = 'Asia/Dubai';
  phone.net.requests.length = 0;
  await phone.sync.wake();
  expect(phone.net.requests[0]).toBe('profiles');
  expect(await zone()).toBe('Asia/Dubai');
  await phone.sync.wake();
  expect(asked()).toBe(1);

  phone.clock.timeZone = 'Mars/Base';
  phone.cards.updateCard(TODAY, { rounds: 5 });
  expect(await phone.sync.wake()).toBeNull();
  expect(await zone()).toBe('Asia/Dubai');
  expect(await rows(person.id)).toHaveLength(1);
  await phone.sync.wake();
  expect(asked()).toBe(2);

  // With the session of somebody else nothing is changed, so it does not count as sent.
  phone.clock.timeZone = 'Asia/Tokyo';
  phone.changeSession(await newPerson(server));
  expect(await phone.sync.wake()).toBe('later');
  phone.changeSession(person);
  await phone.sync.wake();
  expect(await zone()).toBe('Asia/Tokyo');

  // Without internet it is tried again.
  phone.clock.timeZone = 'Asia/Kolkata';
  phone.net.online = false;
  expect(await phone.sync.wake()).toBe('offline');
  phone.net.online = true;
  await phone.sync.wake();
  expect(await zone()).toBe('Asia/Kolkata');
  log.mockRestore();
});

test('failures are tried again after longer and longer waits, and an edit is sent after a moment', async () => {
  jest.useFakeTimers();
  try {
    let tries = 0;
    let trouble: SyncProblem | null = new SyncProblem('offline');
    const fake = {
      goals: async () => {
        tries++;
        if (trouble) throw trouble;
        return [];
      },
      cards: async function* () {},
    } as unknown as SyncServer;
    let ready = 0;
    const store = { unsent: () => ({ ready, goals: 0, since: null }), timeZone: () => 'Asia/Kolkata', refusedDay: () => null, goalsToSend: () => [], daysToSend: () => [], takeGoals: () => {}, fetchedUntil: () => null } as unknown as SyncStore;
    let edit = () => {};
    const sync = createSync(fake, () => 'Asia/Kolkata');
    sync.start('someone', store, { subscribe: (listener) => ((edit = listener), () => {}) });
    const counts: number[] = [];
    for (const seconds of [0, 29, 1, 60, 119, 1, 300, 900, 899, 1]) {
      await jest.advanceTimersByTimeAsync(seconds * 1000);
      counts.push(tries);
    }
    expect(counts).toEqual([1, 1, 2, 3, 3, 4, 5, 6, 6, 7]);
    trouble = null;
    ready = 1;
    edit();
    await jest.advanceTimersByTimeAsync(2000);
    edit();
    ready = 0;
    await jest.advanceTimersByTimeAsync(2900);
    expect(tries).toBe(7);
    await jest.advanceTimersByTimeAsync(100);
    expect(tries).toBe(8);
    await jest.advanceTimersByTimeAsync(3_600_000);
    expect(tries).toBe(8);
    // An edit during a run needs a second one, a moment later.
    ready = 1;
    const run = sync.wake();
    edit();
    await run;
    ready = 0;
    await jest.advanceTimersByTimeAsync(3000);
    expect(tries).toBe(10);
    // Android says every few seconds that the internet is there.
    for (const isThere of [true, true, true, false, false, true, true]) {
      sync.noticeInternet(isThere);
      await jest.advanceTimersByTimeAsync(3000);
    }
    expect(tries).toBe(12);
    sync.stop();
  } finally {
    jest.useRealTimers();
  }
});
