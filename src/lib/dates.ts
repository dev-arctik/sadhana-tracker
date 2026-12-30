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

// How many days this day lies before the other one.
export const daysFrom = (day: string, later: string) => Math.round((fromDay(later).getTime() - fromDay(day).getTime()) / 86_400_000);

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

// "23 to 29 December", or "30 November to 6 December". The year is added only when the last day is not in this year. With "between" it is "between 23 and 29 December".
export function dayRange(from: string, to: string, today: string, look: 'to' | 'between' = 'to'): string {
  const [first, last] = [fromDay(from), fromDay(to)];
  const otherYear = from.slice(0, 4) !== to.slice(0, 4);
  const start = from.slice(0, 7) === to.slice(0, 7) ? '' : ` ${MONTHS[first.getMonth()]}${otherYear ? ` ${first.getFullYear()}` : ''}`;
  const end = otherYear || to.slice(0, 4) !== today.slice(0, 4) ? ` ${last.getFullYear()}` : '';
  const [before, middle] = look === 'to' ? ['', 'to'] : ['between ', 'and'];
  return `${before}${first.getDate()}${start} ${middle} ${last.getDate()} ${MONTHS[last.getMonth()]}${end}`;
}

// "27, 28 and 29 December", or "30 November and 1 December". The days are in order.
export function dayList(days: string[], today: string): string {
  const texts = days.map((day, index) => {
    const date = fromDay(day);
    // The month is written once for all its days, at the last one.
    if (days[index + 1]?.slice(0, 7) === day.slice(0, 7)) return String(date.getDate());
    return `${date.getDate()} ${MONTHS[date.getMonth()]}${day.slice(0, 4) === today.slice(0, 4) ? '' : ` ${date.getFullYear()}`}`;
  });
  return texts.length < 2 ? texts.join('') : `${texts.slice(0, -1).join(', ')} and ${texts.at(-1)}`;
}

// A month is a text like "2026-12".
export const monthOf = (day: string) => day.slice(0, 7);

export function addMonths(month: string, count: number): string {
  const [year, number] = month.split('-').map(Number);
  const months = year * 12 + number - 1 + count;
  return `${String(Math.floor(months / 12)).padStart(4, '0')}-${two((months % 12) + 1)}`;
}

export function monthDays(month: string): string[] {
  const [year, number] = month.split('-').map(Number);
  const count = new Date(year, number, 0, 12).getDate();
  return Array.from({ length: count }, (_, index) => `${month}-${two(index + 1)}`);
}

// The weeks of a month from Monday to Sunday, as a calendar shows them. Null is a place before the first or after the last day.
export function monthWeeks(month: string): (string | null)[][] {
  const days = monthDays(month);
  const before = (fromDay(days[0]).getDay() + 6) % 7;
  const places = [...Array<null>(before).fill(null), ...days];
  const weeks = Math.ceil(places.length / 7);
  return Array.from({ length: weeks }, (_, week) => Array.from({ length: 7 }, (_, index) => places[week * 7 + index] ?? null));
}

// "December 2026"
export function monthName(month: string): string {
  const [year, number] = month.split('-').map(Number);
  return `${MONTHS[number - 1]} ${year}`;
}

export const dayNumber = (day: string) => Number(day.slice(8));

export const weekday = (day: string) => WEEKDAYS[fromDay(day).getDay()];

export const shortWeekday = (day: string) => weekday(day).slice(0, 3);
