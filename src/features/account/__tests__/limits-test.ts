// src/features/account/__tests__/limits-test.ts
// Tests for the name, the temple or city, and the size of the photo.
import { checkName, checkTempleOrCity, tidy } from '../limits';
import { PHOTO, shrink } from '../shrink';

const ofBytes = (bytes: number) => Buffer.alloc(bytes).toString('base64');

test('a name needs 2 to 60 letters, counted without extra spaces', () => {
  for (const name of ['Om', 'अ आ', 'a'.repeat(60), `  ${'a'.repeat(60)}  `, '🙏'.repeat(60)]) expect(checkName(name)).toBeNull();
  for (const name of ['', '   ', 'A', ' A ', 'a'.repeat(61)]) expect(checkName(name)).toEqual(expect.any(String));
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
