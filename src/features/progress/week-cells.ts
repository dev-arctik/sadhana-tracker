// src/features/progress/week-cells.ts
// What the week table shows for one day below the rounds, in the short form that fits a narrow column, and in full for the screen reader.
import { sayMinutes, total } from '@/features/card/summary';
import { sayTime, splitTime } from '@/features/card/times';
import type { Card } from '@/features/card/types';

export type WeekCell = { name: string; short: string; spoken: string } | { name: string; short: null; spoken: null };

// Whole hours are marked with h, everything else is in minutes, as the line below the table explains.
const shortMinutes = (minutes: number) => (minutes > 0 && minutes % 60 === 0 ? `${minutes / 60} h` : String(minutes));

function shortTime(time: string, is24: boolean) {
  const { hour, minute } = splitTime(time, is24);
  return `${hour}:${minute}`;
}

export function weekCells({ reading, hearing, seva, noSeva, wakeTime, sleepTime, phoneWasteMinutes }: Card, is24: boolean): WeekCell[] {
  const cell = <Value>(name: string, value: Value | null, short: (value: Value) => string, spoken: (value: Value) => string): WeekCell =>
    value === null ? { name, short: null, spoken: null } : { name, short: short(value), spoken: spoken(value) };
  const minutes = (name: string, value: number | null) => cell(name, value, shortMinutes, sayMinutes);
  const time = (name: string, value: string | null) => cell(
      name,
      value,
      (one) => shortTime(one, is24),
      (one) => sayTime(one, is24),
    );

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
