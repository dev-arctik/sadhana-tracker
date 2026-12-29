// src/features/card/day-picker.tsx
// Calendar button that opens any day up to today, so older days can be filled in or corrected. Touching a day opens it at once.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { IconButton, useTheme } from 'react-native-paper';

import { addMonths, monthOf } from '@/lib/dates';
import { AppWindow } from '@/ui/app-window';
import type { Step } from '@/ui/period-row';
import { ignoreTaps } from '@/ui/tap-guard';
import { iconButton, space } from '@/ui/theme';

import { MonthCalendar } from './month-calendar';

type Props = { day: string; today: string; onChoose: (day: string) => void };

function CalendarWindow({ day, today, onChoose, onClose }: Props & { onClose: () => void }) {
  const [month, setMonth] = useState(monthOf(day));

  function move(step: Step) {
    setMonth((now) => (step === 1 && now >= monthOf(today) ? now : addMonths(now, step)));
  }

  function choose(chosen: string) {
    // The second tap of a double tap would otherwise reach the screen below the window.
    ignoreTaps();
    onClose();
    if (chosen !== day) onChoose(chosen);
  }

  return (
    <AppWindow title="Choose a day" onClose={onClose} actions={[{ label: 'Cancel', onPress: onClose }]}>
      <View style={styles.calendar}>
        <MonthCalendar month={month} today={today} selected={day} onMove={move} onChoose={choose} />
      </View>
    </AppWindow>
  );
}

export function DayPicker(props: Props) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <>
      <IconButton icon="calendar-month-outline" size={24} iconColor={colors.onSurfaceVariant} accessibilityLabel="Choose a day" onPress={() => setOpen(true)} style={iconButton} />
      {open && <CalendarWindow {...props} onClose={() => setOpen(false)} />}
    </>
  );
}

const styles = StyleSheet.create({
  // Always as high as a month of six weeks. Otherwise the window changes its height and the arrow moves away from under the finger.
  // The sides take back some of the window's own space, so a day is wide enough to touch.
  calendar: { minHeight: 378, marginHorizontal: -space.l },
});
