// src/features/account/__tests__/account-store-test.ts
// Tests for signing in, the start and signing out, through the real Supabase library. The stand-in server checks the protection of the sign-in like the real one.
import { openCards } from '@/features/card/__tests__/open-cards';

import { MESSAGES, readReturn } from '../account-server';
import type { StartAnswers } from '../types';
import { ANANDA, createWorld, GOVINDA } from './stand-in';

const TODAY = '2026-12-29';
const answers: StartAnswers = { step: 3, name: '  Ananda   Das ', templeOrCity: ' Pune ', photo: null, role: 'devotee', goal: 16 };

type App = ReturnType<ReturnType<typeof createWorld>['startApp']>;

const settled = () => new Promise((resolve) => setTimeout(resolve, 20));

// Signs in and fills in the start, as a new person does.
async function join(app: App, change: Partial<StartAnswers> = {}) {
  await app.store.signIn();
  expect(app.store.getState().step).toBe('start');
  expect(await app.store.finishStart({ ...answers, ...change })).toBeNull();
  expect(app.store.getState().step).toBe('ready');
}

// Messages about failures are also written to the log, which would fill the test's output.
beforeEach(() => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  jest.restoreAllMocks();
});

// A card as the server gives it back.
const EMPTY = {
  mala_goal: 9, rounds: null, wake_time: null, sleep_time: null, phone_waste_minutes: null, no_seva: false,
  reading: [], hearing: [], seva: [], edited_at: '2026-12-20T12:00:00.000Z', updated_at: '2026-12-20T12:00:01.123456+00:00',
};

describe('without a server', () => {
  test('the app opens the cards of this phone and never asks to sign in', () => {
    const world = createWorld();
    const cards = openCards(world.db, () => world.clock.now);
    cards.updateCard(TODAY, { rounds: 12 });
    const { store, opened } = world.startApp({ withServer: false });
    expect(store.getState()).toEqual({ step: 'ready', profile: null });
    expect(opened.cards!.getCard(TODAY).rounds).toBe(12);
    expect(world.net.requests).toEqual([]);
  });

  test('an incoming sign-in address changes nothing', async () => {
    const { store } = createWorld().startApp({ withServer: false });
    await store.receive('sadhana://auth-callback?code=stolen');
    expect(store.getState().step).toBe('ready');
  });

  test('it never shows the cards of an account', async () => {
    const world = createWorld();
    const app = world.startApp();
    await join(app);
    app.opened.cards!.updateCard(TODAY, { rounds: 16 });
    expect(world.startApp({ withServer: false }).opened.cards!.getCard(TODAY).rounds).toBeNull();
  });
});

describe('signing in', () => {
  test('a new person goes through the start to the first card', async () => {
    const world = createWorld();
    const app = world.startApp();
    expect(app.store.getState()).toMatchObject({ step: 'signIn', busy: false, problem: null });
    await join(app, { goal: 4 });
    expect(app.store.getState()).toEqual({ step: 'ready', profile: { name: 'Ananda Das', templeOrCity: 'Pune', role: 'devotee' } });
    expect(app.opened.cards!.getGoal(TODAY)).toBe(4);
    expect(world.people.get(ANANDA)).toMatchObject({ profile: { display_name: 'Ananda Das', temple_or_city: 'Pune' }, goals: [{ starts_on: TODAY, goal: 4 }] });
  });

  test('after a restart the person is still signed in, also without internet and with an old session', async () => {
    const world = createWorld();
    await join(world.startApp());
    world.net.online = false;
    const session = JSON.parse(world.phone.get('session')!);
    world.phone.set('session', JSON.stringify({ ...session, expires_at: 1000 }));
    const app = world.startApp();
    expect(app.store.getState()).toMatchObject({ step: 'ready', profile: { name: 'Ananda Das' } });
    await settled();
    expect(app.store.getState().step).toBe('ready');
    // The library keeps trying for half a minute. This lets it finish.
    world.net.online = true;
    await app.client.auth.getSession();
  });

  test('closing the browser says so calmly, and a second try works', async () => {
    const { store, browser, as } = createWorld().startApp();
    browser.answer = async () => null;
    await store.signIn();
    expect(store.getState()).toMatchObject({ step: 'signIn', busy: false, problem: MESSAGES.notFinished });
    as(ANANDA);
    await store.signIn();
    expect(store.getState().step).toBe('start');
  });

  test('saying no on the page of Google counts as not finished', async () => {
    const { store, browser } = createWorld().startApp();
    browser.answer = async () => 'sadhana://auth-callback?error=access_denied&error_description=The+user+denied';
    // Twice, because the address is the same each time.
    for (const time of [1, 2]) {
      await store.signIn();
      expect([time, store.getState()]).toEqual([time, { step: 'signIn', busy: false, retry: false, problem: MESSAGES.notFinished }]);
    }
  });

  test('the button never stays busy, whatever the browser comes back with', async () => {
    const world = createWorld();
    const { store, browser } = world.startApp();
    browser.answer = async () => 'sadhana://auth-callback-evil?code=a';
    await store.signIn();
    expect(store.getState()).toMatchObject({ busy: false, problem: MESSAGES.notFinished });
    browser.answer = async () => {
      world.phone.clear();
      return 'sadhana://auth-callback?code=a';
    };
    await store.signIn();
    expect(store.getState()).toMatchObject({ busy: false, problem: MESSAGES.notFinished });
  });

  test('without internet the browser never opens', async () => {
    const world = createWorld();
    const { store, browser } = world.startApp();
    browser.answer = jest.fn();
    world.net.online = false;
    await store.signIn();
    expect(store.getState()).toMatchObject({ busy: false, problem: MESSAGES.offline });
    world.net.online = true;
    world.net.broken = true;
    await store.signIn();
    expect(store.getState()).toMatchObject({ busy: false, problem: MESSAGES.serverDown });
    expect(browser.answer).not.toHaveBeenCalled();
  });

  test('internet that goes away while the browser is open is said, too', async () => {
    const world = createWorld();
    const { store, browser } = world.startApp();
    const agree = browser.answer;
    browser.answer = async (address) => {
      world.net.online = false;
      return agree(address);
    };
    await store.signIn();
    expect(store.getState()).toMatchObject({ step: 'signIn', problem: MESSAGES.offline });
  });

  test('no browser on the phone gives a message', async () => {
    const { store, browser } = createWorld().startApp();
    browser.answer = async () => {
      throw new Error('No matching browser activity found');
    };
    await store.signIn();
    expect(store.getState()).toMatchObject({ busy: false, problem: MESSAGES.failed });
  });

  test('the return address may come twice, and also when the app was closed in the meantime', async () => {
    const world = createWorld();
    const first = world.startApp();
    let address = '';
    const agree = first.browser.answer;
    first.browser.answer = async (page) => {
      address = (await agree(page))!;
      void first.store.receive(address);
      return address;
    };
    await first.store.signIn();
    expect(first.store.getState().step).toBe('start');

    const second = createWorld();
    const closed = second.startApp();
    let late = '';
    const agreeLate = closed.browser.answer;
    closed.browser.answer = (page) => {
      agreeLate(page).then((value) => (late = value!));
      return new Promise(() => {});
    };
    void closed.store.signIn();
    await settled();
    const opened = second.startApp();
    await opened.store.receive(late);
    expect(opened.store.getState().step).toBe('start');
  });

  test('a session is never taken from an address', async () => {
    const world = createWorld();
    const { store, browser } = world.startApp();
    browser.answer = async () => 'sadhana://auth-callback#access_token=evil&refresh_token=evil';
    await store.signIn();
    expect(store.getState()).toMatchObject({ step: 'signIn', problem: MESSAGES.failed });
    expect(world.phone.has('session')).toBe(false);
  });

  test('a used, old, foreign or invented code signs nobody in', async () => {
    const world = createWorld();
    const { store, browser } = world.startApp();
    const agree = browser.answer;
    const later = jest.spyOn(Date, 'now');
    const cases: [string, (page: string) => Promise<string | null>][] = [
      ['invented', async () => 'sadhana://auth-callback?code=invented'],
      ['made for another phone', async () => createForeign()],
      [
        'too old',
        async (page) => {
          const address = await agree(page);
          const real = Date.now();
          later.mockReturnValue(real + 6 * 60 * 1000);
          return address;
        },
      ],
    ];
    const createForeign = () => world.auth.agree(new URLSearchParams({ code_challenge: 'x', code_challenge_method: 's256', redirect_to: 'sadhana://auth-callback' }), GOVINDA);
    for (const [, answer] of cases) {
      browser.answer = answer;
      await store.signIn();
      expect(store.getState()).toMatchObject({ step: 'signIn', busy: false, problem: MESSAGES.tooLate });
      expect(world.phone.has('session')).toBe(false);
    }
  });

  test('an address nobody waits for is ignored, signed out and signed in', async () => {
    const world = createWorld();
    const app = world.startApp();
    for (const query of ['code=stranger', 'error=access_denied', '']) {
      await app.store.receive(`sadhana://auth-callback?${query}`);
      expect(app.store.getState()).toMatchObject({ step: 'signIn', busy: false, problem: null });
    }
    await join(app);
    const before = world.phone.get('session');
    const asked = world.net.requests.length;
    await app.store.receive('sadhana://auth-callback?code=stranger');
    expect(app.store.getState().step).toBe('ready');
    expect(world.phone.get('session')).toBe(before);
    expect(world.net.requests).toHaveLength(asked);
  });

  test('only the exact address counts', () => {
    expect(readReturn('sadhana://auth-callback?code=a')).toEqual({ code: 'a', refused: false });
    expect(readReturn('sadhana://auth-callback/?code=a#')).toEqual({ code: 'a', refused: false });
    for (const other of ['sadhana://day/2026-12-29?code=a', 'sadhana://auth-callback-evil?code=a', 'https://auth-callback?code=a', 'sadhana:///auth-callback?code=a', '']) expect(readReturn(other)).toBeNull();
  });
});

describe('the session', () => {
  test('one that the server no longer accepts asks to sign in again and keeps the cards', async () => {
    const world = createWorld();
    const app = world.startApp();
    await join(app);
    app.opened.cards!.updateCard(TODAY, { rounds: 16 });
    world.auth.revoke(ANANDA);
    world.phone.set('session', JSON.stringify({ ...JSON.parse(world.phone.get('session')!), expires_at: 1000 }));
    const later = world.startApp();
    expect(later.store.getState().step).toBe('ready');
    await later.client.auth.getSession();
    expect(later.store.getState()).toMatchObject({ step: 'signIn', problem: MESSAGES.ended });
    await later.store.signIn();
    expect(later.store.getState().step).toBe('ready');
    expect(later.opened.cards!.getCard(TODAY).rounds).toBe(16);
  });

  test.each(['before', 'after'])('a sign-out that is still going on does not spoil the next sign-in, when it ends %s the account is chosen', async (order) => {
    const world = createWorld();
    await join(world.startApp());
    world.phone.set('session', JSON.stringify({ ...JSON.parse(world.phone.get('session')!), expires_at: 1000 }));
    let answered = () => {};
    world.net.renewing = new Promise((resolve) => (answered = resolve));
    const app = world.startApp();
    // The app stops waiting for the server after three seconds, the library does not.
    await app.store.signOut();
    app.as(GOVINDA);
    const agree = app.browser.answer;
    app.browser.answer = async (page) => {
      if (order === 'before') answered();
      await settled();
      return agree(page);
    };
    const next = app.store.signIn();
    await settled();
    await settled();
    answered();
    await next;
    await settled();
    expect(app.store.getState()).toEqual({ step: 'start', account: GOVINDA });
    expect(JSON.parse(world.phone.get('session')!).user.id).toBe(GOVINDA);
  });

  test('an unreadable session counts as signed out', () => {
    const world = createWorld();
    world.phone.set('session', '{broken');
    expect(world.startApp().store.getState().step).toBe('signIn');
  });

  test('when the server cannot say whether the account is new, trying again needs no new sign-in', async () => {
    const world = createWorld();
    const { store, browser } = world.startApp();
    const agree = browser.answer;
    browser.answer = jest.fn(agree);
    await store.signIn();
    world.net.online = false;
    const again = world.startApp();
    await settled();
    expect(again.store.getState()).toMatchObject({ step: 'signIn', retry: true, busy: false, problem: MESSAGES.offline });
    world.net.online = true;
    again.browser.answer = jest.fn();
    await again.store.signIn();
    expect(again.store.getState().step).toBe('start');
    expect(again.browser.answer).not.toHaveBeenCalled();
  });
});

// Cards, a goal and a draft from before anybody signed in.
const filled = (world: ReturnType<typeof createWorld>) => {
  world.clock.now = new Date(2026, 11, 20, 20, 0);
  const cards = openCards(world.db, () => world.clock.now);
  cards.updateCard('2026-12-20', { rounds: 16 });
  world.clock.now = new Date(2026, 11, 25, 20, 0);
  cards.setGoal(4);
  cards.updateCard('2026-12-25', { rounds: 4 });
  world.db.runSync("INSERT INTO drafts (owner_id, path, title, card_date, content) VALUES (?, '/goal', 'Goal', NULL, '8')", [cards.owner]);
  world.clock.now = new Date(2026, 11, 29, 20, 0);
};

describe('the cards on this phone', () => {
  test('go to the first account, with their old goals and drafts, and the server hears every goal', async () => {
    const world = createWorld();
    filled(world);
    const app = world.startApp();
    await app.store.signIn();
    expect(app.store.cardsWaiting(ANANDA)).toBe(2);
    const start = app.store.startAnswers(ANANDA);
    expect(start.goal).toBe(4);
    await app.store.finishStart({ ...start, name: 'Ananda' });
    expect(app.opened.cards!.getCard('2026-12-20')).toMatchObject({ rounds: 16, malaGoal: 16 });
    expect(app.opened.cards!.getCard('2026-12-25')).toMatchObject({ rounds: 4, malaGoal: 4 });
    expect(app.opened.drafts!.read('/goal')?.value).toBe(8);
    expect(world.people.get(ANANDA)!.goals).toEqual([
      { starts_on: '2026-12-20', goal: 16 },
      { starts_on: '2026-12-25', goal: 4 },
      { starts_on: TODAY, goal: 4 },
    ]);
  });

  test('a new goal chosen at the start counts from today, also for the card of today', async () => {
    const world = createWorld();
    filled(world);
    openCards(world.db, () => world.clock.now).updateCard(TODAY, { rounds: 5 });
    const app = world.startApp();
    await join(app, { goal: 8 });
    expect(app.opened.cards!.getCard('2026-12-25').malaGoal).toBe(4);
    expect(app.opened.cards!.getCard(TODAY)).toMatchObject({ rounds: 5, malaGoal: 8 });
    expect(world.people.get(ANANDA)!.goals.at(-1)).toEqual({ starts_on: TODAY, goal: 8 });
  });

  test('a second account gets its own set and each sees only its own', async () => {
    const world = createWorld();
    filled(world);
    const app = world.startApp();
    await join(app);
    await app.store.signOut();
    app.as(GOVINDA);
    await app.store.signIn();
    expect(app.store.cardsWaiting(GOVINDA)).toBe(0);
    expect(app.store.startAnswers(GOVINDA)).toMatchObject({ name: '', goal: 16 });
    await app.store.finishStart({ ...answers, name: 'Govinda', goal: 1 });
    expect([...app.opened.cards!.getAllRounds()]).toEqual([]);
    expect(app.opened.drafts!.list()).toEqual([]);
    app.opened.cards!.updateCard('2026-12-20', { rounds: 1 });
    await app.store.signOut();
    world.people.get(ANANDA)!.cards = [{ ...EMPTY, card_date: '2026-12-20', rounds: 16 }];
    app.as(ANANDA);
    await app.store.signIn();
    expect(app.store.getState()).toMatchObject({ step: 'ready', profile: { name: 'Ananda Das' } });
    expect(app.opened.cards!.getCard('2026-12-20')).toMatchObject({ rounds: 16, malaGoal: 9 });
  });

  test('the wrong account can be left at the start without taking them', async () => {
    const world = createWorld();
    filled(world);
    const app = world.startApp();
    app.as(GOVINDA);
    await app.store.signIn();
    app.store.keepAnswers(GOVINDA, { ...answers, name: 'Govinda' });
    await app.store.signOut();
    app.as(ANANDA);
    await app.store.signIn();
    expect(app.store.cardsWaiting(ANANDA)).toBe(2);
    expect(app.store.startAnswers(ANANDA).name).toBe('');
  });

  test('a person who has an account already gets the goals from the server on a new phone', async () => {
    const world = createWorld();
    world.people.set(ANANDA, { profile: { display_name: 'Ananda', temple_or_city: null, role: 'mentor' }, goals: [{ starts_on: '2026-11-01', goal: 25 }], photo: null });
    const app = world.startApp();
    await app.store.signIn();
    expect(app.store.getState()).toEqual({ step: 'ready', profile: { name: 'Ananda', templeOrCity: null, role: 'mentor' } });
    expect(app.opened.cards!.getGoal(TODAY)).toBe(25);
  });

  test('when both the phone and the account have goals, those of the account count and old cards keep theirs', async () => {
    const world = createWorld();
    filled(world);
    world.people.set(ANANDA, { profile: { display_name: 'Ananda', temple_or_city: null, role: 'devotee' }, goals: [{ starts_on: '2026-11-01', goal: 25 }], photo: null });
    const app = world.startApp();
    await app.store.signIn();
    expect(app.opened.cards!.getGoal(TODAY)).toBe(25);
    expect(app.opened.cards!.getCard('2026-12-25')).toMatchObject({ rounds: 4, malaGoal: 4 });
    expect(world.db.getAllSync('SELECT starts_on, goal, needs_sync FROM mala_goals', [])).toEqual([{ starts_on: '2026-11-01', goal: 25, needs_sync: 0 }]);
  });
});

describe('the start', () => {
  test('answers survive closing the app, and without internet nothing is lost', async () => {
    const world = createWorld();
    const app = world.startApp();
    await app.store.signIn();
    app.store.keepAnswers(ANANDA, { ...answers, photo: 'abc' });
    world.net.online = false;
    expect(await app.store.finishStart({ ...answers, photo: 'abc' })).toBe(MESSAGES.offline);
    expect(app.store.getState().step).toBe('start');
    world.net.online = true;
    const again = world.startApp();
    await settled();
    expect(again.store.startAnswers(ANANDA)).toEqual({ ...answers, photo: 'abc' });
    expect(await again.store.finishStart(again.store.startAnswers(ANANDA))).toBeNull();
    expect(world.people.get(ANANDA)!.photo).toBe('abc');
    expect(world.db.getAllSync('SELECT * FROM start_answers', [])).toEqual([]);
  });

  test('a phone with a date in the future is told so, and nothing is lost', async () => {
    const world = createWorld();
    openCards(world.db, () => world.clock.now);
    world.clock.server = new Date(2026, 11, 20, 20, 0);
    const app = world.startApp();
    await app.store.signIn();
    expect(await app.store.finishStart(answers)).toBe(MESSAGES.wrongDate);
    world.clock.server = undefined;
    expect(await app.store.finishStart(answers)).toBeNull();
  });

  test.each([
    ['ahead', new Date(2027, 2, 1, 20, 0), TODAY],
    ['far behind', new Date(1999, 5, 1, 20, 0), '2000-01-01'],
  ])('a phone whose date was once %s can finish it, with the goal it had', async (_, wrong, startsOn) => {
    const world = createWorld();
    const { now } = world.clock;
    world.clock.now = wrong;
    openCards(world.db, () => world.clock.now).setGoal(4);
    world.clock.now = now;
    openCards(world.db, () => now).updateCard(TODAY, { rounds: 5 });
    const app = world.startApp();
    await app.store.signIn();
    const start = app.store.startAnswers(ANANDA);
    expect(start.goal).toBe(4);
    expect(await app.store.finishStart({ ...start, name: 'Ananda' })).toBeNull();
    expect(app.opened.cards!.getCard(TODAY)).toMatchObject({ rounds: 5, malaGoal: 4 });
    expect(app.opened.cards!.getGoal(TODAY)).toBe(4);
    expect(world.people.get(ANANDA)!.goals[0]).toEqual({ starts_on: startsOn, goal: 4 });
  });

  test.each(['at once', 'after a restart'])('when the answer of the server is lost, the chosen goal still counts for the card of today, %s', async (when) => {
    const world = createWorld();
    const cards = openCards(world.db, () => world.clock.now);
    cards.setGoal(18);
    cards.updateCard(TODAY, { rounds: 5 });
    let app = world.startApp();
    await app.store.signIn();
    world.net.loseAnswer = true;
    expect(await app.store.finishStart({ ...answers, goal: 4 })).toBe(MESSAGES.offline);
    if (when === 'at once') expect(await app.store.finishStart({ ...answers, goal: 4 })).toBeNull();
    else {
      app = world.startApp();
      await settled();
    }
    expect(app.store.getState().step).toBe('ready');
    expect(app.opened.cards!.getCard(TODAY)).toMatchObject({ rounds: 5, malaGoal: 4 });
  });

  test('an account that the server had already made is opened, not made twice', async () => {
    const world = createWorld();
    const app = world.startApp();
    await app.store.signIn();
    world.people.set(ANANDA, { profile: { display_name: 'From before', temple_or_city: null, role: 'devotee' }, goals: [{ starts_on: TODAY, goal: 2 }], photo: null });
    expect(await app.store.finishStart(answers)).toBeNull();
    expect(app.store.getState()).toMatchObject({ step: 'ready', profile: { name: 'From before' } });
    expect(app.opened.cards!.getGoal(TODAY)).toBe(2);
  });
});

const count = (world: ReturnType<typeof createWorld>, table: string) => world.db.getFirstSync<{ n: number }>(`SELECT count(*) AS n FROM ${table}`, [])!.n;

describe('signing out', () => {
  test('works without internet and takes the sent cards of this account off the phone', async () => {
    const world = createWorld();
    const app = world.startApp();
    await join(app);
    app.opened.cards!.updateCard(TODAY, { rounds: 16 });
    world.db.runSync('UPDATE daily_cards SET needs_sync = 0', []);
    world.db.runSync('UPDATE mala_goals SET needs_sync = 0', []);
    world.sync.left = { days: [TODAY], goal: null, ready: { cards: 1, goals: 0 }, offline: true };
    // The screen asks before it goes on, so nothing is gone yet.
    expect(await app.store.lastCards()).toEqual(world.sync.left);
    expect(app.store.getState().step).toBe('ready');
    expect(app.opened.cards!.getCard(TODAY).rounds).toBe(16);
    world.net.online = false;
    const seen: unknown[] = [];
    app.store.subscribe(() => seen.push([app.store.getState().step, count(world, 'daily_cards')]));
    await app.store.signOut();
    // The screens let go of the cards before those are deleted.
    expect(seen).toEqual([['signIn', 1], ['signIn', 0]]);
    expect(app.store.getState()).toMatchObject({ step: 'signIn', busy: false, problem: null });
    expect(world.sync.open).toBeNull();
    expect(world.phone.has('session')).toBe(false);
    expect(world.startApp().store.getState().step).toBe('signIn');
    expect(['owners', 'daily_cards', 'mala_goals'].map((table) => count(world, table))).toEqual([0, 0, 0]);
  });

  test('leaves cards alone that belong to no account yet', async () => {
    const world = createWorld();
    filled(world);
    const app = world.startApp();
    await app.store.signIn();
    await app.store.signOut();
    expect(count(world, 'daily_cards')).toBe(2);
  });

  test('when the server ends the session, the cards stay for the next sign-in', async () => {
    const world = createWorld();
    const app = world.startApp();
    await join(app);
    app.opened.cards!.updateCard(TODAY, { rounds: 16 });
    expect(world.sync.open).toBe(ANANDA);
    await app.client.auth.signOut({ scope: 'local' });
    await settled();
    expect(app.store.getState().step).toBe('signIn');
    expect(world.sync.open).toBeNull();
    expect(count(world, 'daily_cards')).toBe(1);
    await app.store.signIn();
    expect(app.opened.cards!.getCard(TODAY).rounds).toBe(16);
  });
});
