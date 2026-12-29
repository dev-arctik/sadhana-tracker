// src/features/progress/week-view.tsx
// The week on the Progress tab: seven days that end on the given day, the streak of now, and the reading time of those days.
import { StyleSheet } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { sayMinutes } from '@/features/card/summary';
import { useAllRounds, useReadingMinutes } from '@/features/card/use-card';
import { malaStreak } from '@/features/streak/streak';
import { addDays, dayRange } from '@/lib/dates';
import { PeriodRow } from '@/ui/period-row';

import { BigNumbers } from './big-numbers';
import type { PeriodProps } from './types';
import { WeekTable } from './week-table';

export function WeekView({ end, today, sides, onMove }: PeriodProps & { sides: number }) {
  const { colors } = useTheme();
  const days = [-6, -5, -4, -3, -2, -1, 0].map((offset) => addDays(end, offset));
  const streak = malaStreak(useAllRounds(), today);
  const reading = useReadingMinutes(days);

  return (
    <>
      <PeriodRow
        title={dayRange(days[0], end, today)}
        previousLabel="Previous 7 days"
        nextLabel={end < today ? 'Next 7 days' : null}
        onMove={onMove}
      />
      <WeekTable days={days} today={today} sides={sides} />
      <Text style={[styles.text, { color: colors.onSurfaceVariant }]}>Times are in minutes unless marked h. Tap a day to fill or correct it. A day counts for your streak when you meet its goal, also when you fill it in later.</Text>
      <BigNumbers
        numbers={[
          { value: streak === 0 ? 'Not yet' : streak === 1 ? '1 day' : `${streak} days`, label: 'Mala streak' },
          { value: reading === null ? '–' : sayMinutes(reading), label: end === today ? 'Reading, last 7 days' : 'Reading, these 7 days' },
        ]}
      />
    </>
  );
}

const styles = StyleSheet.create({ text: { fontSize: 14, lineHeight: 19 } });
