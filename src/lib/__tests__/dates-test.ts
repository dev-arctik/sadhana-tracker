// src/lib/__tests__/dates-test.ts
// Tests for the 2 am rule and the date helpers. The automatic check also runs this file in time zones where the clocks change.
import { addDays, isRealDay, longDate, nextDayChange, sadhanaDay, shortWeekday, toDay } from '../dates';

const at = (year: number, month: number, date: number, hours: number, minutes = 0, seconds = 0) => new Date(year, month - 1, date, hours, minutes, seconds);

describe('the day changes at 2 am', () => {
  test.each([
    ['late evening', at(2026, 12, 29, 23, 59, 59), '2026-12-29'],
    ['midnight still counts for the day before', at(2026, 12, 30, 0, 0), '2026-12-29'],
    ['12:40 am still counts for the day before', at(2026, 12, 30, 0, 40), '2026-12-29'],
    ['the last second before 2 am', at(2026, 12, 30, 1, 59, 59), '2026-12-29'],
    ['2 am is the new day', at(2026, 12, 30, 2, 0), '2026-12-30'],
    ['new year', at(2027, 1, 1, 1, 0), '2026-12-31'],
    ['leap day', at(2028, 3, 1, 1, 30), '2028-02-29'],
  ])('%s', (_name, now, expected) => {
    expect(sadhanaDay(now)).toBe(expected);
  });

  test('holds on every day of two years, also when the clocks change', () => {
    for (let index = 0; index < 730; index++) {
      const noon = at(2026, 1, 1 + index, 12);
      const day = toDay(noon);
      expect(sadhanaDay(noon)).toBe(day);
      expect(sadhanaDay(new Date(noon.getFullYear(), noon.getMonth(), noon.getDate(), 0, 30))).toBe(addDays(day, -1));
      expect(sadhanaDay(new Date(noon.getFullYear(), noon.getMonth(), noon.getDate(), 3))).toBe(day);
      expect(sadhanaDay(nextDayChange(noon))).toBe(addDays(day, 1));
      expect(sadhanaDay(new Date(nextDayChange(noon).getTime() - 1))).toBe(day);
    }
  });

  test('the next change is today at 2 am before that hour, and tomorrow after it', () => {
    expect(nextDayChange(at(2026, 12, 30, 1, 15))).toEqual(at(2026, 12, 30, 2));
    expect(nextDayChange(at(2026, 12, 30, 2, 0))).toEqual(at(2026, 12, 31, 2));
  });
});

test('moves between days across months and years', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
});

test('knows real days from impossible ones', () => {
  expect(isRealDay('2028-02-29')).toBe(true);
  expect(isRealDay('2026-02-29')).toBe(false);
  expect(isRealDay('2026-1-2')).toBe(false);
  expect(isRealDay('hello')).toBe(false);
});

test('writes dates as in the design', () => {
  expect(longDate('2026-12-29', '2026-12-29')).toBe('Tuesday 29 December');
  expect(longDate('2025-12-29', '2026-12-29')).toBe('Monday 29 December 2025');
  expect(shortWeekday('2026-12-29')).toBe('Tue');
});
