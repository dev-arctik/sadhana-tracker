// src/features/people/__tests__/profile-test.ts
// Tests with the project's real SQL for my own profile: saving name and photo, a too old version that sends nothing, and an account that is deleted on another phone.
import { createPhone, day, newPerson, testServer } from '@/features/sync/__tests__/phones';

import { sayProfileProblem } from '../words';

const server = testServer();
const PHOTO = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200, 1), Buffer.from([0xff, 0xd9])]).toString('base64');

beforeEach(() => void jest.spyOn(console, 'error').mockImplementation(() => {}));
afterEach(() => void jest.restoreAllMocks());

test('name, place and photo are saved, and the photo can be removed', async () => {
  const phone = await createPhone(server).meet(await newPerson(server));
  expect(await phone.people.loadMe()).toBeNull();
  expect(phone.people.getState()).toMatchObject({ me: { name: 'Ananda', templeOrCity: null }, myPhoto: null });
  expect(await phone.people.saveProfile({ name: 'Ananda Das', templeOrCity: 'Pune' }, PHOTO)).toEqual({ name: null, photo: null });
  await phone.people.loadMe();
  expect(phone.people.getState()).toMatchObject({ me: { name: 'Ananda Das', templeOrCity: 'Pune' }, myPhoto: PHOTO });
  expect(await phone.people.saveProfile({ name: 'Ananda Das', templeOrCity: 'Pune' }, null)).toEqual({ name: null, photo: null });
  await phone.people.loadMe();
  expect(phone.people.getState().myPhoto).toBeNull();
});

test('when only one of the two is saved, the message says which', async () => {
  const phone = await createPhone(server).meet(await newPerson(server));
  await phone.people.loadMe();
  phone.net.before = async ({ path }) => {
    if (path.endsWith('set_my_photo')) throw new TypeError('Network request failed');
  };
  const failed = await phone.people.saveProfile({ name: 'Govinda', templeOrCity: null }, PHOTO);
  expect(failed).toEqual({ name: null, photo: 'offline' });
  expect(phone.people.getState()).toMatchObject({ me: { name: 'Govinda' }, myPhoto: null });
  expect(sayProfileProblem(failed, { words: true, photo: true })).toBe('Your name is saved, but your photo is not. Please try again.');
  expect(sayProfileProblem({ name: 'down', photo: null }, { words: true, photo: true })).toBe('Your photo is saved, but your name is not. Please try again.');
  expect(sayProfileProblem({ name: null, photo: null }, { words: true, photo: true })).toBeNull();
});

test('a paused sync sends and fetches nothing, still counts what waits, and sends it when it goes on', async () => {
  const phone = await createPhone(server).signIn(await newPerson(server));
  phone.sync.pause(true);
  phone.net.requests.length = 0;
  phone.cards.updateCard(day(5), { rounds: 7 });
  await phone.sync.wake();
  expect(phone.net.requests).toEqual([]);
  expect(phone.sync.left().days).toEqual([day(5)]);
  phone.sync.pause(false);
  await phone.sync.wake();
  expect(phone.sync.left().days).toEqual([]);
});

test('after the account is deleted on the server, the server says so clearly and my profile is missing', async () => {
  const me = await newPerson(server);
  const phone = await createPhone(server).signIn(me);
  expect(await phone.account.isGone()).toBe(false);
  await phone.account.deleteAccount();
  expect(await phone.account.isGone()).toBe(true);
  expect(await server.sql('select 1 from auth.users where id = $1 union all select 1 from public.profiles where id = $1', [me.id])).toEqual([]);
  phone.others.start(me.id);
  await phone.people.load();
  expect(phone.missing).toContain(me.id);
});
