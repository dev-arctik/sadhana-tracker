// src/features/update/__tests__/updates-test.ts
// Tests for the update notice: what latest.json means for the installed version, and what the app still knows without internet.
import { openNodeDb } from '@/lib/db/__tests__/node-db';
import { prepareDatabase } from '@/lib/db/migrations';

import { judge, readLatest } from '../latest';
import { createUpdates, sayVersionRow } from '../updates';

const LATEST = { versionCode: 10100, versionName: '1.1', notes: 'Comments are easier to find.', apkUrl: 'https://example.com/sadhana.apk', minVersionCode: 0 };

test('versions are compared by their number', () => {
  const latest = readLatest({ ...LATEST, sha256: 'abc' });
  expect(latest).toEqual(LATEST);
  expect(judge(latest, 10000)).toBe('new');
  expect(judge(latest, 10100)).toBe('none');
  expect(judge(latest, 10200)).toBe('none');
  expect(judge(null, 10000)).toBe('none');
  expect(judge({ ...LATEST, minVersionCode: 10100 }, 10000)).toBe('must');
  expect(judge({ ...LATEST, minVersionCode: 10000 }, 10000)).toBe('new');
  // A mistake in the file must not lock out people who have the newest version.
  expect(judge({ ...LATEST, minVersionCode: 99999 }, 10100)).toBe('none');
});

test.each([null, 'text', {}, { ...LATEST, versionCode: '10100' }, { ...LATEST, minVersionCode: -1 }, { ...LATEST, apkUrl: 'http://example.com/sadhana.apk' }, { ...LATEST, apkUrl: 'javascript:alert(1)' }])('a file that is not right counts for nothing: %j', (value) => {
  expect(readLatest(value)).toBeNull();
});

function setUp() {
  const db = openNodeDb();
  prepareDatabase(db);
  const web = { answer: LATEST as unknown, online: true, asked: 0 };
  const clock = { now: new Date(2026, 11, 29, 20, 0) };
  const fetchLatest = async () => {
    web.asked++;
    if (!web.online) throw new TypeError('Network request failed');
    return web.answer;
  };
  return { web, clock, open: (installed = 10000) => createUpdates(db, { fetchLatest, installed, now: () => clock.now }) };
}

test('the window comes once for each version, also after a restart', async () => {
  const { web, open } = setUp();
  const first = open();
  expect(sayVersionRow(first.getState())).toBeUndefined();
  await first.check();
  expect(first.getState()).toMatchObject({ verdict: 'new', seen: 0 });
  first.closeWindow();
  const second = open();
  expect(second.getState()).toMatchObject({ verdict: 'new', seen: 10100 });
  expect(sayVersionRow(second.getState())).toBe('Version 1.1 is ready');
  web.answer = { ...LATEST, versionCode: 10200 };
  await second.check();
  expect(second.getState().latest!.versionCode).toBeGreaterThan(second.getState().seen);
  expect(open(10200).getState().verdict).toBe('none');
});

test('asks once a day, but again after a failure', async () => {
  const { web, clock, open } = setUp();
  const updates = open(10100);
  web.online = false;
  await updates.check();
  expect(sayVersionRow(updates.getState())).toBe('Could not check for a new version');
  web.online = true;
  await updates.check();
  await updates.check();
  expect(web.asked).toBe(2);
  expect(sayVersionRow(updates.getState())).toBe('You have the latest version');
  clock.now = new Date(2026, 11, 30, 8, 0);
  await updates.check();
  expect(web.asked).toBe(3);
});

test('a version that is too old stays so without internet, and "Fill in my card first" holds until the next start', async () => {
  const { web, open } = setUp();
  web.answer = { ...LATEST, minVersionCode: 10100 };
  const first = open();
  await first.check();
  expect(first.getState().verdict).toBe('must');
  first.putOff();
  web.online = false;
  const second = open();
  await second.check();
  expect(second.getState()).toMatchObject({ verdict: 'must', isPutOff: false });
});
