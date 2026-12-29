// src/lib/__tests__/dates-test.ts
// Tests for the 2 am rule and the date helpers. The automatic check also runs this file in time zones where the clocks change.
import { addDays, addMonths, dayList, dayRange, isRealDay, longDate, monthDays, monthName, monthWeeks, nextDayChange, sadhanaDay, shortWeekday, toDay } from '../dates';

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

describe('months', () => {
  test('moves over the ends of years', () => {
    expect(['2026-12', '2026-01', '2026-06'].map((month) => addMonths(month, 1))).toEqual(['2027-01', '2026-02', '2026-07']);
    expect(['2026-12', '2026-01'].map((month) => addMonths(month, -1))).toEqual(['2026-11', '2025-12']);
    expect(addMonths('2026-01', -25)).toBe('2023-12');
  });

  test('has the right number of days', () => {
    expect(['2026-02', '2028-02', '2026-04', '2026-12'].map((month) => monthDays(month).length)).toEqual([28, 29, 30, 31]);
    expect(monthDays('2028-02').at(-1)).toBe('2028-02-29');
    expect(monthName('2026-12')).toBe('December 2026');
  });

  test('puts every day of four years under its own weekday', () => {
    for (let index = 0; index < 48; index++) {
      const month = addMonths('2025-01', index);
      const weeks = monthWeeks(month);
      expect(weeks.flat().filter(Boolean)).toEqual(monthDays(month));
      for (const week of weeks) {
        expect(week).toHaveLength(7);
        expect(week.some(Boolean)).toBe(true);
        week.forEach((day, place) => day && expect(shortWeekday(day)).toBe(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][place]));
      }
    }
  });
});

test('writes a week as a range', () => {
  expect(dayRange('2026-12-23', '2026-12-29', '2026-12-29')).toBe('23 to 29 December');
  expect(dayRange('2026-11-30', '2026-12-06', '2026-12-29')).toBe('30 November to 6 December');
  expect(dayRange('2025-11-30', '2025-12-06', '2026-12-29')).toBe('30 November to 6 December 2025');
  expect(dayRange('2026-12-30', '2027-01-05', '2027-01-05')).toBe('30 December 2026 to 5 January 2027');
  expect(dayRange('2026-12-03', '2026-12-29', '2026-12-29', 'between')).toBe('between 3 and 29 December');
});

test('lists days with each month written once', () => {
  expect(dayList(['2026-12-29'], '2026-12-29')).toBe('29 December');
  expect(dayList(['2026-12-27', '2026-12-28', '2026-12-29'], '2026-12-29')).toBe('27, 28 and 29 December');
  expect(dayList(['2026-11-30', '2026-12-01'], '2026-12-29')).toBe('30 November and 1 December');
  expect(dayList(['2026-12-30', '2026-12-31', '2027-01-01'], '2027-01-01')).toBe('30, 31 December 2026 and 1 January');
});

test('writes dates as in the design', () => {
  expect(longDate('2026-12-29', '2026-12-29')).toBe('Tuesday 29 December');
  expect(longDate('2025-12-29', '2026-12-29')).toBe('Monday 29 December 2025');
  expect(shortWeekday('2026-12-29')).toBe('Tue');
});
