// src/lib/dates.ts
// Date rules used across the app, as plain functions: when the sadhana day changes, moving between days, and how dates are written.
// A day is always a text like "2026-12-29", the same form the database uses, so it never shifts with the time zone.

// The day changes at 2 am, so a card filled at 12:40 am still counts for the day before (P10, decided).
const DAY_STARTS_AT_HOUR = 2;

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const two = (value: number) => String(value).padStart(2, '0');

export function toDay(date: Date): string {
  return `${String(date.getFullYear()).padStart(4, '0')}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

// Noon is used because some time zones skip midnight when the clocks change.
export function fromDay(day: string): Date {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date, 12);
}

export function isRealDay(day: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && toDay(fromDay(day)) === day;
}

export function addDays(day: string, count: number): string {
  const date = fromDay(day);
  date.setDate(date.getDate() + count);
  return toDay(date);
}

// Looks at the clock on the wall instead of subtracting two hours, which would be wrong on nights when the clocks change.
export function sadhanaDay(now: Date): string {
  const calendarDay = toDay(now);
  return now.getHours() < DAY_STARTS_AT_HOUR ? addDays(calendarDay, -1) : calendarDay;
}

export function nextDayChange(now: Date): Date {
  const daysAhead = now.getHours() < DAY_STARTS_AT_HOUR ? 0 : 1;
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysAhead, DAY_STARTS_AT_HOUR);
}

// "Tuesday 29 December". The year is added only when it is not this year.
export function longDate(day: string, today: string): string {
  const date = fromDay(day);
  const text = `${WEEKDAYS[date.getDay()]} ${date.getDate()} ${MONTHS[date.getMonth()]}`;
  return day.slice(0, 4) === today.slice(0, 4) ? text : `${text} ${date.getFullYear()}`;
}

export function shortWeekday(day: string): string {
  return WEEKDAYS[fromDay(day).getDay()].slice(0, 3);
}
