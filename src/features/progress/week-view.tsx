// src/features/progress/week-view.tsx
// The week on the Progress tab: seven days that end on the given day, and the reading time of those days.
import { Text, useTheme } from 'react-native-paper';

import { openDay } from '@/features/card/open-day';
import { sayMinutes } from '@/features/card/summary';
import { useCard, useReadingMinutes } from '@/features/card/use-card';
import { addDays, dayRange } from '@/lib/dates';
import { PeriodRow } from '@/ui/period-row';

import { BigNumbers } from './big-numbers';
import type { PeriodProps } from './types';
import { DayColumn, type Sizes, WeekTable } from './week-table';

function OwnDay({ day, today, sizes }: { day: string; today: string; sizes: Sizes }) {
  return <DayColumn card={useCard(day)} today={today} sizes={sizes} onPress={() => openDay(day, today)} />;
}

export function WeekView({ end, today, sides, onMove }: PeriodProps & { sides: number }) {
  const { colors } = useTheme();
  const days = [-6, -5, -4, -3, -2, -1, 0].map((offset) => addDays(end, offset));
  const reading = useReadingMinutes(days);

  return (
    <>
      <PeriodRow
        title={dayRange(days[0], end, today)}
        previousLabel="Previous 7 days"
        nextLabel={end < today ? 'Next 7 days' : null}
        onMove={onMove}
      />
      <WeekTable sides={sides}>
        {(sizes) => days.map((day) => <OwnDay key={day} day={day} today={today} sizes={sizes} />)}
      </WeekTable>
      <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>Times are in minutes, seva in tasks. Tap a day to fill or correct it. A day counts when you reach your goal, even if you fill it in later.</Text>
      <BigNumbers
        numbers={[{ value: reading === null ? null : sayMinutes(reading), label: end === today ? 'Reading, last 7 days' : 'Reading, these 7 days' }]}
      />
    </>
  );
}
