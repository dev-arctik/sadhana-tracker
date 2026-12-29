// src/features/card/week-strip.tsx
// The last seven days in a row, with a tick on each day the goal was reached. Touching an earlier day opens it.
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Icon, Text, TouchableRipple, useTheme } from 'react-native-paper';

import { addDays, longDate, shortWeekday } from '@/lib/dates';

import { goalMet } from './summary';
import { useCard } from './use-card';

function WeekDay({ day, today }: { day: string; today: string }) {
  const { colors } = useTheme();
  const met = goalMet(useCard(day));
  const isToday = day === today;

  return (
    <TouchableRipple
      borderless
      disabled={isToday}
      accessibilityRole={isToday ? undefined : 'button'}
      accessibilityLabel={`${longDate(day, today)}, ${met ? 'goal met' : 'goal not met'}`}
      onPress={() => router.navigate({ pathname: '/day/[date]', params: { date: day } })}
      style={styles.touch}>
      <View style={styles.day}>
        <Text style={[styles.name, { color: colors.onSurfaceVariant }]}>{shortWeekday(day)}</Text>
        <View style={[styles.mark, met && { backgroundColor: colors.primary }, !met && isToday && { borderWidth: 2, borderColor: colors.outline }]}>
          {met && <Icon source="check" size={18} color={colors.onPrimary} />}
          {!met && !isToday && <View style={[styles.dot, { backgroundColor: colors.outlineVariant }]} />}
        </View>
      </View>
    </TouchableRipple>
  );
}

export function WeekStrip({ today }: { today: string }) {
  return (
    <View style={styles.week}>
      {[-6, -5, -4, -3, -2, -1, 0].map((offset) => (
        <WeekDay key={offset} day={addDays(today, offset)} today={today} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  week: { flexDirection: 'row' },
  touch: { flex: 1, borderRadius: 12 },
  day: { alignItems: 'center', gap: 6 },
  name: { fontSize: 13, lineHeight: 16 },
  mark: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
