// src/features/progress/week-table.tsx
// Seven days next to each other with every item of the card. A whole column is one button that opens its day.
// What was not filled in stays blank, and 0 means none, so the two can never be mixed up.
import { useRef } from 'react';
import { PixelRatio, ScrollView, type ScrollViewInstance, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text, TouchableRipple, useTheme } from 'react-native-paper';

import { DayMark } from '@/features/card/day-mark';
import { openDay } from '@/features/card/open-day';
import { dayState, sayDayRounds } from '@/features/card/summary';
import { useCard } from '@/features/card/use-card';
import { dayNumber, longDate, shortWeekday } from '@/lib/dates';
import { useIs24Hour } from '@/lib/use-24-hour';

import { sayWeekCells, weekCells } from './week-cells';

const NAMES = ['Rounds', 'Reading', 'Hearing', 'Seva', 'Woke', 'Slept', 'Phone'];

// The names and the days are separate columns, so both take their heights from here. Everything grows with the text size of the phone.
function useSizes(sides: number) {
  const { width, fontScale } = useWindowDimensions();
  const scale = Math.max(1, fontScale);
  // The longest name, "Reading", is 48 wide.
  const free = width - sides - 52 * scale;
  // On a normal phone seven days fit. With large text there are fewer, but always whole ones: half a day would show 11:55 as 1:55. The widest time, 04:08, is 34 wide.
  const shown = Math.min(7, Math.max(1, Math.floor(free / (37 * scale))));
  // Whole pixels only, or the lines of the table get small gaps between the days.
  const wholePixels = (size: number) => Math.floor(size * PixelRatio.get()) / PixelRatio.get();
  const day = wholePixels(free / shown);
  const days = day * shown;
  // The names get what is left, so the lines reach the right edge.
  return { names: width - sides - days, day, days, head: 40 * scale, row: 42 * scale, mark: 32 * scale };
}

type Sizes = ReturnType<typeof useSizes>;

function DayColumn({ day, today, sizes }: { day: string; today: string; sizes: Sizes }) {
  const { colors } = useTheme();
  const card = useCard(day);
  const cells = weekCells(card, useIs24Hour());
  const line = { height: sizes.row, borderColor: colors.outlineVariant };
  const isToday = day === today;

  return (
    <TouchableRipple
      accessibilityRole="button"
      accessibilityLabel={`${isToday ? 'Today, ' : ''}${longDate(day, today)}, ${sayDayRounds(card, isToday)}. ${sayWeekCells(cells)}`}
      onPress={() => openDay(day, today)}
      style={{ width: sizes.day }}>
      <View>
        <Text variant="labelMedium" style={[styles.head, { height: sizes.head, color: isToday ? colors.onSurface : colors.onSurfaceVariant }, isToday && styles.today]}>{`${shortWeekday(day)}\n${dayNumber(day)}`}</Text>
        <View style={[styles.cell, line]}>
          <DayMark state={dayState(card)} size={sizes.mark} label={card.rounds === null ? '' : String(card.rounds)} />
        </View>
        {cells.map((cell) => (
          <View key={cell.name} style={[styles.cell, line]}>
            <Text variant="bodyMedium" numberOfLines={1}>
              {cell.short}
            </Text>
            {cell.short !== null && cell.half && (
              <Text variant="labelSmall" style={[styles.half, { color: colors.onSurfaceVariant }]}>
                {cell.half}
              </Text>
            )}
          </View>
        ))}
      </View>
    </TouchableRipple>
  );
}

// sides is the space the screen keeps free left and right of the table.
export function WeekTable({ days, today, sides }: { days: string[]; today: string; sides: number }) {
  const { colors } = useTheme();
  const sizes = useSizes(sides);
  const scroll = useRef<ScrollViewInstance>(null);

  return (
    <View style={styles.table}>
      {/* Each day says these names itself, so the screen reader does not need them alone. */}
      <View importantForAccessibility="no-hide-descendants" style={{ width: sizes.names, paddingTop: sizes.head }}>
        {NAMES.map((name) => (
          <View key={name} style={[styles.name, { height: sizes.row, borderColor: colors.outlineVariant }]}>
            <Text variant="bodyMedium" numberOfLines={1} style={styles.nameText}>
              {name}
            </Text>
          </View>
        ))}
      </View>
      {/* When not all days fit, it starts at the latest ones and always stops at whole days. */}
      <ScrollView ref={scroll} horizontal snapToInterval={sizes.day} decelerationRate="fast" style={{ width: sizes.days, flexGrow: 0 }} onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}>
        {days.map((day) => (
          <DayColumn key={day} day={day} today={today} sizes={sizes} />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  table: { flexDirection: 'row' },
  name: { borderTopWidth: 1, justifyContent: 'center' },
  nameText: { fontWeight: '500' },
  head: { textAlign: 'center' },
  today: { fontWeight: '700' },
  cell: { borderTopWidth: 1, alignItems: 'center', justifyContent: 'center' },
  // Close to its time, so that both fit in the row.
  half: { lineHeight: 13, marginTop: -2 },
});
