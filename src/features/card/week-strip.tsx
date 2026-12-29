// src/features/card/week-strip.tsx
// The last seven days in a row: a tick when the goal was reached, a dot when there were fewer rounds, and nothing when the day was not filled in. Touching an earlier day opens it.
import { StyleSheet, View } from 'react-native';
import { Icon, Text, TouchableRipple } from 'react-native-paper';

import { addDays, longDate, shortWeekday } from '@/lib/dates';
import { radius, space, useAppTheme } from '@/ui/theme';

import { openDay } from './open-day';
import { goalMet, sayDayRounds } from './summary';
import type { DayRounds } from './types';
import { useAllRounds } from './use-card';

function WeekDay({ day, today, rounds }: { day: string; today: string; rounds?: DayRounds }) {
  const { colors } = useAppTheme();
  const isFilled = rounds !== undefined && rounds.rounds !== null;
  const met = rounds !== undefined && goalMet(rounds);
  const isToday = day === today;

  return (
    <TouchableRipple
      borderless
      disabled={isToday}
      accessibilityRole={isToday ? undefined : 'button'}
      accessibilityLabel={`${longDate(day, today)}, ${sayDayRounds(rounds, isToday)}`}
      onPress={() => openDay(day, today)}
      style={styles.touch}>
      <View style={styles.day}>
        <Text variant="labelMedium" maxFontSizeMultiplier={1.4} style={{ color: colors.onSurfaceVariant }}>{shortWeekday(day)}</Text>
        {/* collapsable for the same reason as in day-mark.tsx: without it, a day filled in later gets a square mark. */}
        <View collapsable={false} style={[styles.mark, met && { borderWidth: 1.5, borderColor: colors.tertiary, backgroundColor: colors.goalMet }, !met && isToday && { borderWidth: 2, borderColor: colors.outline }]}>
          {met && <Icon source="check" size={18} color={colors.onGoalMet} />}
          {!met && !isToday && isFilled && <View style={[styles.dot, { backgroundColor: colors.outline }]} />}
        </View>
      </View>
    </TouchableRipple>
  );
}

export function WeekStrip({ today }: { today: string }) {
  const all = useAllRounds();
  const days = [-6, -5, -4, -3, -2, -1, 0].map((offset) => addDays(today, offset));

  return (
    <View style={styles.week}>
      {days.map((day) => (
        <WeekDay key={day} day={day} today={today} rounds={all.get(day)} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  week: { flexDirection: 'row' },
  touch: { flex: 1, borderRadius: radius.medium },
  day: { alignItems: 'center', gap: space.xs },
  mark: { width: 30, height: 30, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 8, height: 8, borderRadius: radius.full },
});
