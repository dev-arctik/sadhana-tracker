// src/features/progress/week-cells.ts
// What the week table shows for one day below the rounds, in the short form that fits a narrow column, and in full for the screen reader.
import { sayMinutes, total } from '@/features/card/summary';
import { type Half, sayTime, splitTime } from '@/features/card/times';
import type { Card } from '@/features/card/types';

// half is am or pm, which stands below the time. Without it 12:30 at night and 12:30 at noon would look the same.
export type WeekCell = { name: string; short: string; half?: Half | null; spoken: string } | { name: string; short: null; spoken: null };

export function weekCells({ reading, hearing, seva, noSeva, wakeTime, sleepTime, phoneWasteMinutes }: Card, is24: boolean): WeekCell[] {
  // Always minutes and never hours, so the numbers of a row can be compared.
  const minutes = (name: string, value: number | null): WeekCell =>
    value === null ? { name, short: null, spoken: null } : { name, short: String(value), spoken: sayMinutes(value) };
  const time = (name: string, value: string | null): WeekCell => {
    if (value === null) return { name, short: null, spoken: null };
    const { hour, minute, half } = splitTime(value, is24);
    return { name, short: `${hour}:${minute}`, half, spoken: sayTime(value, is24) };
  };

  const sevaMinutes = total(seva);
  return [
    minutes('Reading', total(reading)),
    minutes('Hearing', total(hearing)),
    // Seva can be described without saying how long it took.
    sevaMinutes === null && seva.length > 0 ? { name: 'Seva', short: 'Yes', spoken: 'yes, without a time' } : minutes('Seva', noSeva ? 0 : sevaMinutes),
    time('Woke', wakeTime),
    time('Slept', sleepTime),
    minutes('Phone', phoneWasteMinutes),
  ];
}

export function sayWeekCells(cells: WeekCell[]): string {
  const filled = cells.filter(({ spoken }) => spoken !== null).map(({ name, spoken }) => `${name} ${spoken}.`);
  const empty = cells.filter(({ spoken }) => spoken === null).map(({ name }) => name);
  return [...filled, ...(empty.length > 0 ? [`Not filled in: ${empty.join(', ')}.`] : [])].join(' ');
}
