// src/features/people/__tests__/people-store-test.ts
// Tests for links between people: several phones with the real app code, and a server with the project's real SQL.
import { createPhone, day, newPerson, type Person, type Phone, startServer } from '@/features/sync/__tests__/phones';

import { sortLinks } from '../rules';
import { NOBODY, OFFER } from '../people-store';

const server = startServer();
afterAll(() => server.stop());

afterEach(() => {
  jest.restoreAllMocks();
});

type Who = NonNullable<Parameters<typeof newPerson>[3]>;
const someone = (who: Who = {}) => newPerson(server, 16, day(20), who);
const phoneOf = (person: Person) => createPhone(server).meet(person);
const linksOf = ({ people }: Phone) => (people.getState().links ?? []).map(({ person, kind, status, iAsked, iAmDevotee }) => [person.name, kind, status, iAsked, iAmDevotee]);
const until = async (isDone: () => boolean) => {
  for (let tries = 0; !isDone(); tries++) {
    if (tries > 200) throw new Error('This never happened.');
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
};
const quietly = () => jest.spyOn(console, 'error').mockImplementation(() => {});

// Two people who know each other already.
async function linked(kind: 'mentor' | 'counsellor' = 'mentor') {
  const [devotee, guide] = [await someone({ name: 'Ananda' }), await someone({ name: 'Govinda', role: 'counsellor' })];
  const [mine, theirs] = [await phoneOf(devotee), await phoneOf(guide)];
  expect(await mine.people.ask(guide.id, { kind, iAmDevotee: true })).toBeNull();
  await theirs.people.load();
  expect(await theirs.people.answer(theirs.people.getState().links![0].id, true)).toBeNull();
  await mine.people.load();
  return { devotee, guide, mine, theirs };
}

describe('links', () => {
  test('a devotee asks, the mentor accepts, and either can end it', async () => {
    const { mine, theirs } = await linked();
    expect(linksOf(mine)).toEqual([['Govinda', 'mentor', 'active', true, true]]);
    expect(linksOf(theirs)).toEqual([['Ananda', 'mentor', 'active', false, false]]);
    expect(await theirs.people.end(theirs.people.getState().links![0].id)).toBeNull();
    expect(linksOf(theirs)).toEqual([]);
    await mine.people.load();
    expect(linksOf(mine)).toEqual([['Govinda', 'mentor', 'ended', true, true]]);
  });

  test('a counsellor offers, the devotee declines, and the offer can be cancelled', async () => {
    const [devotee, guide] = [await someone(), await someone({ name: 'Govinda', role: 'counsellor' })];
    const [mine, theirs] = [await phoneOf(devotee), await phoneOf(guide)];
    expect(await theirs.people.ask(devotee.id, { kind: 'counsellor', iAmDevotee: false })).toBeNull();
    await mine.people.load();
    expect(await mine.people.answer(mine.people.getState().links![0].id, false)).toBeNull();
    expect(linksOf(mine)).toEqual([]);
    expect(await theirs.people.ask(devotee.id, { kind: 'mentor', iAmDevotee: false })).toBeNull();
    const waiting = theirs.people.getState().links!.find(({ status }) => status === 'pending')!;
    expect(await theirs.people.end(waiting.id)).toBeNull();
    expect(linksOf(theirs)).toEqual([['Ananda', 'counsellor', 'declined', true, false]]);
  });

  test('a new counsellor takes the place in one step', async () => {
    const { devotee, mine, theirs } = await linked('counsellor');
    const next = await someone({ name: 'Keshava', role: 'counsellor' });
    expect(await mine.people.ask(next.id, { kind: 'counsellor', iAmDevotee: true })).toBeNull();
    expect(sortLinks(mine.people.getState().links!, new Set()).counsellor?.person.name).toBe('Govinda');
    const third = await phoneOf(next);
    expect(await third.people.answer(third.people.getState().links![0].id, true)).toBeNull();
    await Promise.all([mine.people.load(), theirs.people.load()]);
    expect(linksOf(mine)).toEqual([['Keshava', 'counsellor', 'active', true, true]]);
    expect(linksOf(theirs)).toEqual([['Ananda', 'counsellor', 'ended', false, false]]);
    expect(await theirs.people.ask(devotee.id, { kind: 'counsellor', iAmDevotee: false })).toBe('counsellorPlaceTaken');
  });

  test('says why something was refused', async () => {
    const { devotee, guide, mine, theirs } = await linked();
    const other = await someone();
    expect(await mine.people.ask(guide.id, { kind: 'mentor', iAmDevotee: true })).toBe('alreadyOpen');
    expect(await mine.people.ask(other.id, { kind: 'mentor', iAmDevotee: true })).toBe('roleNotAllowed');
    expect(await theirs.people.changeRole('devotee')).toBe('endLinksFirst');
    const { id } = mine.people.getState().links![0];
    expect(await mine.people.answer(id, true)).toBe('notOpen');
    await mine.people.end(id);
    expect(await theirs.people.end(id)).toBe('notOpen');
    // The list is fetched again after a refusal.
    expect(linksOf(theirs)).toEqual([['Ananda', 'mentor', 'ended', false, false]]);
    expect(await theirs.people.changeRole('mentor')).toBeNull();
    expect(theirs.profiles.get(guide.id)?.role).toBe('mentor');
    expect(theirs.people.getState().me).toEqual({ role: 'mentor', isVisible: true });
    expect(devotee.id).not.toBe(guide.id);
  });

  test('a request whose answer was lost is not called a failure', async () => {
    const guide = await someone({ role: 'mentor' });
    const phone = await phoneOf(await someone());
    phone.net.after = async ({ path }) => {
      if (/request_link|end_link|change_role/.test(path)) throw new TypeError('Network request failed');
    };
    expect(await phone.people.ask(guide.id, { kind: 'mentor', iAmDevotee: true })).toBeNull();
    expect(linksOf(phone)).toHaveLength(1);
    expect(await phone.people.end(phone.people.getState().links![0].id)).toBeNull();
    expect(await phone.people.changeRole('mentor')).toBeNull();
  });

  test('without internet it says so, and nothing is sent later', async () => {
    const guide = await someone({ role: 'mentor' });
    const phone = await phoneOf(await someone());
    phone.net.online = false;
    expect(await phone.people.ask(guide.id, { kind: 'mentor', iAmDevotee: true })).toBe('offline');
    expect(phone.people.getState()).toMatchObject({ links: [], trouble: 'offline', busy: false });
    phone.net.online = true;
    // Only the request was lost, and the look afterwards works.
    phone.net.before = async ({ path }) => {
      if (path.endsWith('request_link')) throw new TypeError('Network request failed');
    };
    expect(await phone.people.ask(guide.id, { kind: 'mentor', iAmDevotee: true })).toBe('offline');
    expect(phone.people.getState()).toMatchObject({ links: [], trouble: null });
  });
});

describe('a hidden person', () => {
  test('looks the same to the one who asks, whatever they are', async () => {
    const holder = await phoneOf(await someone({ name: 'Holder', role: 'counsellor' }));
    const seen: unknown[] = [];
    for (const asker of ['devotee', 'counsellor'] as const) {
      const phone = await phoneOf(await someone({ name: 'Asker', role: asker }));
      for (const role of ['devotee', 'mentor', 'counsellor'] as const) {
        const hidden = await someone({ name: 'Hidden', role, isVisible: true });
        // This one has a counsellor already, which must not show either.
        await holder.people.ask(hidden.id, { kind: 'counsellor', iAmDevotee: false });
        const theirs = await phoneOf(hidden);
        await theirs.people.answer(theirs.people.getState().links![0].id, true);
        await server.sql('update public.profiles set is_visible = false where id = $1', [hidden.id]);
        phone.net.requests.length = 0;
        expect(await phone.people.loadPerson(hidden.id)).toBeNull();
        const { people, photos } = phone.people.getState();
        const asks = asker === 'devotee' ? [{ kind: 'counsellor', iAmDevotee: true } as const] : [{ kind: 'counsellor', iAmDevotee: true } as const, { kind: 'counsellor', iAmDevotee: false } as const];
        const answers = [];
        for (const ask of asks) answers.push(await phone.people.ask(hidden.id, ask));
        seen.push({ asker, person: { ...people[hidden.id], id: '' }, photo: photos[hidden.id], answers, rows: linksOf(phone).filter(([name]) => name === 'Hidden'), requests: [...phone.net.requests] });
        for (const { id } of phone.people.getState().links!) await phone.people.end(id);
      }
    }
    for (const one of seen) expect(one).toEqual((one as { asker: string }).asker === 'devotee' ? seen[0] : seen[3]);
    expect(seen[0]).toMatchObject({ person: { name: 'Hidden', role: null, templeOrCity: null, streak: null }, answers: [null] });
  });
});

describe('search', () => {
  const find = async (phone: Phone, text: string) => {
    phone.people.search(text);
    await until(() => !phone.people.getState().search.busy);
    return phone.people.getState().search;
  };

  test('finds people with what they show, and no photo of a hidden one', async () => {
    const [visible, hidden] = [await someone({ name: 'Radhika One', role: 'mentor' }), await someone({ name: 'Radhika Two', isVisible: false })];
    await server.sql(`insert into public.profile_photos (owner_id, photo) select id, '\\xffd8ff'::bytea from public.profiles where display_name like 'Radhika%'`);
    const phone = await phoneOf(await someone());
    expect((await find(phone, ' radhika  ')).found).toEqual({
      text: 'radhika',
      people: [
        { id: visible.id, name: 'Radhika One', role: 'mentor', templeOrCity: null, streak: 0 },
        { id: hidden.id, name: 'Radhika Two', role: null, templeOrCity: null, streak: null },
      ],
    });
    await until(() => visible.id in phone.people.getState().photos);
    expect(Object.keys(phone.people.getState().photos)).toEqual([visible.id]);
    // A photo goes as soon as the profile is hidden.
    await server.sql('update public.profiles set is_visible = false where id = $1', [visible.id]);
    await phone.people.loadPerson(visible.id);
    expect(phone.people.getState().photos).toEqual({});
    expect(phone.people.getState().people[visible.id]?.role).toBeNull();
  });

  test('asks only from two letters on, and an old answer never replaces a new one', async () => {
    await someone({ name: 'Slow Das' });
    await someone({ name: 'Quick Das' });
    const phone = await phoneOf(await someone());
    phone.net.requests.length = 0;
    phone.people.search('s');
    expect(phone.people.getState().search).toEqual({ busy: false, found: null, trouble: null });
    let letGo = () => {};
    phone.net.before = ({ body }) => (body.p_query === 'slow' ? new Promise((resolve) => (letGo = () => resolve())) : Promise.resolve());
    phone.people.search('slow');
    await until(() => phone.net.requests.includes('search_people'));
    expect((await find(phone, 'quick')).found?.people.map(({ name }) => name)).toEqual(['Quick Das']);
    letGo();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(phone.people.getState().search.found?.text).toBe('quick');
    expect((await find(phone, 'nobody at all')).found).toEqual({ text: 'nobody at all', people: [] });
    phone.net.online = false;
    expect(await find(phone, 'quick')).toEqual({ busy: false, found: null, trouble: 'offline' });
  });

  test('somebody whose account is gone', async () => {
    const guide = await someone({ role: 'mentor' });
    const phone = await phoneOf(await someone());
    await phone.people.loadPerson(guide.id);
    await server.sql('delete from auth.users where id = $1', [guide.id]);
    expect(await phone.people.loadPerson(guide.id)).toBeNull();
    expect(phone.people.getState().people).toEqual({ [guide.id]: null });
  });
});

describe('another account on the same phone', () => {
  test('sees nothing of the one before, also not from an answer that comes late', async () => {
    const { devotee, guide, mine: phone } = await linked();
    const next = await someone({ name: 'Next' });
    // Every kind of question is still on its way when the person signs out.
    const waiting: (() => void)[] = [];
    phone.net.after = () => new Promise((resolve) => void waiting.push(resolve));
    const all = [phone.people.load(), phone.people.loadPerson(guide.id), phone.people.loadStreak(guide.id), phone.people.changeRole('mentor')];
    phone.people.search('govinda');
    await until(() => waiting.length >= 7);
    phone.people.stop();
    expect(phone.people.getState()).toEqual(NOBODY);
    phone.net.after = async () => {};
    phone.profiles.clear();
    await phone.meet(next);
    const clean = phone.people.getState();
    expect(clean).toMatchObject({ links: [], photos: {}, people: {}, streaks: {}, search: { found: null } });
    waiting.forEach((letGo) => letGo());
    await Promise.all(all);
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(phone.people.getState()).toEqual(clean);
    expect(phone.profiles.has(devotee.id)).toBe(false);
  });

  test('has its own removed lines, which outlive a sign-out', async () => {
    const { devotee, guide, mine, theirs } = await linked();
    await theirs.people.end(theirs.people.getState().links![0].id);
    await mine.people.load();
    const [line] = sortLinks(mine.people.getState().links!, mine.people.getState().closed).closed;
    mine.people.closeNotice(line.id);
    const lines = () => sortLinks(mine.people.getState().links!, mine.people.getState().closed).closed;
    expect(lines()).toEqual([]);
    mine.people.stop();
    await mine.meet(guide);
    expect(mine.people.getState().closed.has(line.id)).toBe(false);
    mine.people.stop();
    await mine.meet(devotee);
    expect(lines()).toEqual([]);
    // Nothing on the phone tells who it was about.
    expect(JSON.stringify(mine.db.getAllSync('SELECT * FROM closed_notices', []))).not.toContain(guide.id);
  });
});

test('the offer to find a guide goes for good with the first request', async () => {
  const guide = await someone({ role: 'mentor' });
  const phone = await phoneOf(await someone());
  expect(phone.people.getState().closed.has(OFFER)).toBe(false);
  await phone.people.ask(guide.id, { kind: 'mentor', iAmDevotee: true });
  await phone.people.end(phone.people.getState().links![0].id);
  expect(phone.people.getState()).toMatchObject({ links: [] });
  expect(phone.people.getState().closed.has(OFFER)).toBe(true);
});

test('when the server is down the old list stays, and an older answer never replaces a newer one', async () => {
  const log = quietly();
  const { devotee, mine } = await linked();
  mine.net.status = 503;
  await mine.people.load();
  expect(mine.people.getState()).toMatchObject({ trouble: 'down', busy: false });
  expect(linksOf(mine)).toHaveLength(1);
  mine.net.status = 0;
  let letGo = () => {};
  mine.net.after = ({ path }) => (path.endsWith('my_links') ? new Promise((resolve) => (letGo = () => resolve())) : Promise.resolve());
  const old = mine.people.load();
  await until(() => mine.net.requests.at(-1) === 'profiles' || mine.net.requests.at(-1) === 'my_links');
  await new Promise((resolve) => setTimeout(resolve, 50));
  mine.net.after = async () => {};
  await mine.people.end(mine.people.getState().links![0].id);
  letGo();
  await old;
  expect(linksOf(mine)).toEqual([]);
  expect(mine.people.getState().busy).toBe(false);
  expect(devotee.id).toBeTruthy();
  log.mockRestore();
});
