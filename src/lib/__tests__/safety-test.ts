// src/lib/__tests__/safety-test.ts
// Guards rules that nobody would notice being broken: which screens need a signed-in person, how the sign-in is protected, and what stays out of the app.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import appConfig from '../../../app.config';
import { CARD_SCREENS } from '../screens';

const SRC = join(__dirname, '..', '..');
const files = (folder: string) => readdirSync(join(SRC, folder), { recursive: true }).map(String);

test('every screen is either on the list of card screens or one of the two that come before', () => {
  const screens = files('app')
    .filter((file) => file.endsWith('.tsx') && !/(^|\/)(_layout|\+[\w-]+)\.tsx$/.test(file))
    .map((file) => (file.startsWith('(tabs)/') ? '(tabs)' : file.replace('.tsx', '')));
  expect([...new Set(screens)].sort()).toEqual([...CARD_SCREENS, 'sign-in', 'start'].sort());
});

test('the pages that the framework makes for developers are replaced', () => {
  expect(files('app')).toContain('+not-found.tsx');
  expect(appConfig.plugins).toContainEqual(['expo-router', { sitemap: false }]);
});

test('nothing of the stand-in server is used by the app', () => {
  const app = files('.').filter((file) => /\.tsx?$/.test(file) && !file.includes('__tests__'));
  expect(app.length).toBeGreaterThan(50);
  for (const file of app) expect(readFileSync(join(SRC, file), 'utf8')).not.toMatch(/stand-in-auth|['"][./]+\/dev\//);
});

test('the phone gives the library real random numbers and SHA-256', async () => {
  const known = globalThis.crypto;
  const sha256 = (data: Uint8Array) => createHash('sha256').update(data).digest();
  jest.doMock('expo-crypto', () => ({
    CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
    getRandomValues: (values: Uint32Array) => values.fill(7),
    digest: async (_: string, data: Uint8Array) => new Uint8Array(sha256(data)).buffer,
  }));
  try {
    Object.defineProperty(globalThis, 'crypto', { value: undefined, configurable: true });
    jest.requireActual('../sign-in-crypto');
    const text = new TextEncoder().encode('sadhana');
    expect(Buffer.from(await crypto.subtle.digest('SHA-256', text))).toEqual(sha256(text));
    expect([...crypto.getRandomValues(new Uint32Array(2))]).toEqual([7, 7]);
    expect(() => crypto.subtle.digest('SHA-1', text)).toThrow();
  } finally {
    Object.defineProperty(globalThis, 'crypto', { value: known, configurable: true });
  }
});
