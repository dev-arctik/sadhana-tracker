// src/features/account/__tests__/limits-test.ts
// Tests for the name, the temple or city, and the size of the photo.
import { checkSeva } from '@/features/card/limits';
import { tidy } from '@/lib/tidy';

import { checkName, checkTempleOrCity, fittingGoals } from '../limits';
import { PHOTO, shrink } from '../shrink';

const ofBytes = (bytes: number) => Buffer.alloc(bytes).toString('base64');

test('a name needs 2 to 60 letters, counted without extra spaces', () => {
  for (const name of ['Om', 'अ आ', 'a'.repeat(60), `  ${'a'.repeat(60)}  `, '🙏'.repeat(60)]) expect(checkName(name)).toBeNull();
  for (const name of ['', '   ', 'A', ' A ', 'a'.repeat(61)]) expect(checkName(name)).toEqual(expect.any(String));
});

// Signs without a shape that are easy to forget.
const RARE = ['\u034f', '\u061c', '\u115f', '\u1160', '\u17b4', '\u180e', '\uffa0', '\ufe00', '\ufe0f'];

test('seva needs something that can be seen', () => {
  for (const description of ['', '\n\n', '\u200b', ...RARE]) expect(checkSeva({ description, minutes: null })?.message).toBe('Write what seva you did.');
  expect(checkSeva({ description: 'Kitchen', minutes: null })).toBeNull();
});

test('a name has no invisible signs and stays on one line', () => {
  for (const name of ['\u200b\u200b\u200b', '\u200d\u200c', '\u3164\u2800', ...RARE.map((sign) => sign.repeat(3))]) expect(checkName(name)).toBe('Write your name.');
  expect(checkName('\u200dA\u200d')).toEqual(expect.any(String));
  expect(tidy('Damodara\u202e Das\nYour\u2028counsellor\ufeff')).toBe('Damodara Das Your counsellor');
  // The joiner is part of how these are written.
  for (const name of ['श्री क्\u200dष', '👨\u200d👩\u200d👧 Das', '❤\ufe0f Das']) expect(tidy(name)).toBe(name);
});

test('goals from a wrong date are moved to where the server can store them', () => {
  const goal = (startsOn: string, value: number) => ({ startsOn, goal: value });
  const fit = (...goals: ReturnType<typeof goal>[]) => fittingGoals(goals, '2026-12-29');
  expect(fit()).toEqual([]);
  expect(fit(goal('2026-12-01', 16), goal('2026-12-29', 4))).toEqual([goal('2026-12-01', 16), goal('2026-12-29', 4)]);
  expect(fit(goal('2026-12-01', 16), goal('2027-03-01', 4))).toEqual([goal('2026-12-01', 16)]);
  expect(fit(goal('2027-03-01', 8), goal('2027-04-01', 4))).toEqual([goal('2026-12-29', 8)]);
  expect(fit(goal('1970-01-01', 2), goal('1999-06-01', 8), goal('2026-12-25', 4))).toEqual([goal('2000-01-01', 8), goal('2026-12-25', 4)]);
});

test('the temple or city may be empty and has up to 60 letters', () => {
  for (const place of ['', '  ', 'Pune', 'a'.repeat(60)]) expect(checkTempleOrCity(place)).toBeNull();
  expect(checkTempleOrCity('a'.repeat(61))).toEqual(expect.any(String));
  expect(tidy('  ISKCON \n NVCC   Pune ')).toBe('ISKCON NVCC Pune');
});

describe('the photo', () => {
  test('is saved once when it is small enough at once', async () => {
    const save = jest.fn(async () => ofBytes(PHOTO.bytes));
    expect(await shrink(4000, save)).toBe(ofBytes(PHOTO.bytes));
    expect(save.mock.calls).toEqual([[512, 0.8]]);
  });

  test('loses quality first and then size, until it fits', async () => {
    const save = jest.fn(async (side: number, quality: number) => ofBytes(side * side * quality));
    const photo = await shrink(4000, save);
    expect(Buffer.from(photo!, 'base64').length).toBeLessThanOrEqual(PHOTO.bytes);
    expect(save.mock.calls).toEqual([[512, 0.8], [512, 0.6], [512, 0.4], [384, 0.4]]);
  });

  test('is never made larger, and is refused when it cannot get small enough', async () => {
    const save = jest.fn(async () => ofBytes(PHOTO.bytes + 1));
    expect(await shrink(100, save)).toBeNull();
    expect(save).toHaveBeenCalledTimes(5);
    expect(save).toHaveBeenCalledWith(100, 0.8);
  });
});
