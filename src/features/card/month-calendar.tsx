// src/features/card/month-calendar.tsx
// One month with a mark on each day that shows how the rounds went, and arrows to earlier and later months.
// The Progress tab shows it, and the calendar window uses it to choose a day.
import { StyleSheet, View } from 'react-native';
import { Text, TouchableRipple, useTheme } from 'react-native-paper';

import { addMonths, dayNumber, longDate, monthName, monthOf, monthWeeks } from '@/lib/dates';
import { PeriodRow, type Step } from '@/ui/period-row';
import { radius, space, TOUCH } from '@/ui/theme';

import { DayMark } from './day-mark';
import { dayState, sayDayRounds } from './summary';
import { useAllRounds } from './use-card';

type Props = {
  month: string;
  today: string;
  // The day that is open now, when the calendar is used to choose another one.
  selected?: string;
  onMove: (step: Step) => void;
  onChoose: (day: string) => void;
};

export function MonthCalendar({ month, today, selected, onMove, onChoose }: Props) {
  const { colors } = useTheme();
  const all = useAllRounds();

  function cell(day: string) {
    const isLater = day > today;
    const rounds = isLater ? undefined : all.get(day);
    const isSelected = day === selected;
    return (
      <TouchableRipple
        key={day}
        borderless
        disabled={isLater}
        accessibilityRole="button"
        accessibilityLabel={`${day === today ? 'Today, ' : ''}${longDate(day, today)}${isLater ? '' : `, ${sayDayRounds(rounds, day === today)}`}`}
        accessibilityState={{ disabled: isLater, selected: selected === undefined ? undefined : isSelected }}
        onPress={() => onChoose(day)}
        style={styles.cell}>
        <View style={[styles.ring, isSelected && { borderColor: colors.onSurface }]}>
          <DayMark state={dayState(rounds)} size={38} label={String(dayNumber(day))} faint={isLater} />
        </View>
      </TouchableRipple>
    );
  }

  return (
    <View style={styles.month}>
      <PeriodRow
        title={monthName(month)}
        previousLabel={`Previous month, ${monthName(addMonths(month, -1))}`}
        nextLabel={month < monthOf(today) ? `Next month, ${monthName(addMonths(month, 1))}` : null}
        onMove={onMove}
      />
      <View style={styles.weeks}>
        {/* Each day says its own weekday, so the screen reader does not need this row. */}
        <View importantForAccessibility="no-hide-descendants" style={styles.week}>
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((name) => (
            <Text key={name} variant="labelMedium" maxFontSizeMultiplier={1.4} style={[styles.name, { color: colors.onSurfaceVariant }]}>
              {name}
            </Text>
          ))}
        </View>
        {monthWeeks(month).map((week, index) => (
          <View key={index} style={styles.week}>
            {week.map((day, place) => (day ? cell(day) : <View key={place} style={styles.cell} />))}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  month: { gap: space.s },
  weeks: { gap: space.xxs },
  week: { flexDirection: 'row' },
  name: { flex: 1, textAlign: 'center' },
  cell: { flex: 1, height: TOUCH, borderRadius: radius.medium, alignItems: 'center', justifyContent: 'center' },
  ring: { padding: 1, borderWidth: 2, borderColor: 'transparent', borderRadius: radius.medium },
});
