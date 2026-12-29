// src/features/progress/month-view.tsx
// The month on the Progress tab: the calendar, what its marks mean, and how many days and rounds there were.
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { DayMark } from '@/features/card/day-mark';
import { MonthCalendar } from '@/features/card/month-calendar';
import { openDay } from '@/features/card/open-day';
import type { DayState } from '@/features/card/summary';
import { useAllRounds } from '@/features/card/use-card';
import { monthNumbers } from '@/features/streak/streak';
import { monthName, monthOf } from '@/lib/dates';
import { space } from '@/ui/theme';

import { BigNumbers } from './big-numbers';
import type { PeriodProps } from './types';

const LEGEND: { state: DayState; text: string }[] = [
  { state: 'met', text: 'Goal met' },
  { state: 'extra', text: 'Extra rounds' },
  { state: 'below', text: 'Below goal' },
  { state: 'zero', text: '0 rounds' },
];

export function MonthView({ end, today, onMove }: PeriodProps) {
  const month = monthOf(end);
  const { met, counted, rounds } = monthNumbers(useAllRounds(), month, today);

  return (
    <>
      <MonthCalendar month={month} today={today} onMove={onMove} onChoose={(day) => openDay(day, today)} />
      {/* Each day says in words how it went, so the screen reader does not need the legend. */}
      <View importantForAccessibility="no-hide-descendants" style={styles.legend}>
        {LEGEND.map(({ state, text }) => (
          <View key={state} style={styles.meaning}>
            <DayMark state={state} size={18} />
            <Text variant="bodyMedium">{text}</Text>
          </View>
        ))}
      </View>
      <BigNumbers
        numbers={[
          { value: counted === 0 ? null : `${met} of ${counted}`, label: 'Days goal met' },
          { value: rounds === null ? null : String(rounds), label: month === monthOf(today) ? 'Rounds this month' : `Rounds in ${monthName(month)}` },
        ]}
      />
    </>
  );
}

const styles = StyleSheet.create({
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.l, rowGap: space.s },
  meaning: { flexDirection: 'row', alignItems: 'center', gap: space.s },
});
