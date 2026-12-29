// src/features/card/day-picker.tsx
// Calendar button that opens any day up to today, so older days can be filled in or corrected.
import { router } from 'expo-router';
import { useState } from 'react';
import { IconButton, ThemeProvider, useTheme } from 'react-native-paper';
import { DatePickerModal } from 'react-native-paper-dates';

import { fromDay, toDay } from '@/lib/dates';
import { ignoreTaps } from '@/ui/tap-guard';

type Props = { day: string; today: string; onChoose: (day: string) => void };

export function DayPicker({ day, today, onChoose }: Props) {
  const theme = useTheme();
  const { colors, fonts } = theme;
  // The calendar's "Open" button takes its height from this font and has no setting of its own. This makes it 48 high instead of 38.
  const calendarTheme = { ...theme, fonts: { ...fonts, labelLarge: { ...fonts.labelLarge, lineHeight: 30 } } };
  const [open, setOpen] = useState(false);

  return (
    <>
      <IconButton icon="calendar-month-outline" size={24} iconColor={colors.onSurfaceVariant} accessibilityLabel="Choose a day" onPress={() => setOpen(true)} style={{ width: 48, height: 48, margin: 0 }} />
      <ThemeProvider theme={calendarTheme}>
        <DatePickerModal
          locale="en-GB"
          mode="single"
          label="Choose a day"
          saveLabel="Open"
          visible={open}
          date={fromDay(day)}
          validRange={{ endDate: fromDay(today) }}
          // Its typing field turns 30 February into 2 March without a word, so a day can only be touched.
          allowEditing={false}
          onDismiss={() => setOpen(false)}
          onConfirm={({ date }) => {
            setOpen(false);
            ignoreTaps();
            if (date) onChoose(toDay(date));
          }}
        />
      </ThemeProvider>
    </>
  );
}

// Today has its own tab, every other day opens on top of it.
export const openDay = (day: string, today: string) => (day === today ? router.dismissTo('/') : router.navigate({ pathname: '/day/[date]', params: { date: day } }));
