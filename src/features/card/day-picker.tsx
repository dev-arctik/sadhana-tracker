// src/features/card/day-picker.tsx
// Calendar button that opens any day up to today, so older days can be filled in or corrected.
import { router } from 'expo-router';
import { useState } from 'react';
import { IconButton, useTheme } from 'react-native-paper';
import { DatePickerModal } from 'react-native-paper-dates';

import { fromDay, toDay } from '@/lib/dates';

type Props = { day: string; today: string; onChoose: (day: string) => void };

export function DayPicker({ day, today, onChoose }: Props) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <>
      <IconButton icon="calendar-month-outline" size={24} iconColor={colors.onSurfaceVariant} accessibilityLabel="Choose a day" onPress={() => setOpen(true)} style={{ width: 48, height: 48, margin: 0 }} />
      <DatePickerModal
        locale="en-GB"
        mode="single"
        label="Choose a day"
        saveLabel="Open"
        visible={open}
        date={fromDay(day)}
        validRange={{ endDate: fromDay(today) }}
        onDismiss={() => setOpen(false)}
        onConfirm={({ date }) => {
          setOpen(false);
          if (date) onChoose(toDay(date));
        }}
      />
    </>
  );
}

// Today has its own tab, every other day opens on top of it.
export const openDay = (day: string, today: string) => (day === today ? router.dismissTo('/') : router.navigate({ pathname: '/day/[date]', params: { date: day } }));
