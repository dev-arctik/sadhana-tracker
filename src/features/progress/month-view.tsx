// src/features/progress/month-view.tsx
// The month on the Progress tab: the calendar, what its marks mean, and how many days and rounds there were.
import { MonthCalendar } from '@/features/card/month-calendar';
import { openDay } from '@/features/card/open-day';
import { useAllRounds } from '@/features/card/use-card';
import { monthNumbers } from '@/features/streak/streak';
import { monthName, monthOf } from '@/lib/dates';

import { BigNumbers } from './big-numbers';
import { BELOW, Legend, type Meaning, MET } from './legend';
import type { PeriodProps } from './types';

const MEANINGS: Meaning[] = [MET, BELOW, { state: 'zero', text: '0 rounds' }];

export function MonthView({ end, today, onMove }: PeriodProps) {
  const month = monthOf(end);
  const { met, counted, rounds } = monthNumbers(useAllRounds(), month, today);

  return (
    <>
      <MonthCalendar month={month} today={today} onMove={onMove} onChoose={(day) => openDay(day, today)} />
      <Legend meanings={MEANINGS} />
      <BigNumbers
        numbers={[
          { value: counted === 0 ? null : `${met} of ${counted}`, label: 'Days goal met' },
          { value: rounds === null ? null : String(rounds), label: month === monthOf(today) ? 'Rounds this month' : `Rounds in ${monthName(month)}` },
        ]}
      />
    </>
  );
}
