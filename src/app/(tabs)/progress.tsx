// src/app/(tabs)/progress.tsx
// Progress tab: the streak of now, and below it the week or the month, back to any earlier one.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { MonthView } from '@/features/progress/month-view';
import { WeekView } from '@/features/progress/week-view';
import { StreakLabel } from '@/features/streak/streak-label';
import { addDays, addMonths, monthDays, monthOf } from '@/lib/dates';
import { useToday } from '@/lib/use-today';
import type { Step } from '@/ui/period-row';
import { Screen } from '@/ui/screen';
import { Segments } from '@/ui/segments';
import { space } from '@/ui/theme';

const VIEWS = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
] as const;

export default function ProgressScreen() {
  const today = useToday();
  const [view, setView] = useState<'week' | 'month'>('week');
  // One day decides what both views show, so changing the view stays at the same time. Null follows today, also past 2 am.
  const [chosen, setChosen] = useState<string | null>(null);
  const endOf = (day: string | null) => (day !== null && day < today ? day : today);

  function move(step: Step) {
    setChosen((now) => {
      const day = view === 'week' ? addDays(endOf(now), 7 * step) : monthDays(addMonths(monthOf(endOf(now)), step)).at(-1)!;
      return day < today ? day : null;
    });
  }

  const period = { end: endOf(chosen), today, onMove: move };

  return (
    <Screen title="Progress" fullWidth>
      <View style={styles.content}>
        <StreakLabel large today={today} />
        <Segments choices={[...VIEWS]} value={view} onChoose={setView} />
        {view === 'week' ? <WeekView {...period} sides={space.l * 2} /> : <MonthView {...period} />}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ content: { paddingHorizontal: space.l, gap: space.l } });
