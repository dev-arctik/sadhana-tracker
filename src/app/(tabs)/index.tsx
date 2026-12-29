// src/app/(tabs)/index.tsx
// Today tab: the daily card of the current sadhana day with the mala streak, and a way to open earlier days.
import { StyleSheet } from 'react-native';
import { IconButton, useTheme } from 'react-native-paper';

import { CardRows } from '@/features/card/card-rows';
import { DayPicker } from '@/features/card/day-picker';
import { DraftNotice } from '@/features/card/draft-notice';
import { openDay } from '@/features/card/open-day';
import { RoundsBox } from '@/features/card/rounds-box';
import { RoundsCounter } from '@/features/card/rounds-counter';
import { useCard } from '@/features/card/use-card';
import { WeekStrip } from '@/features/card/week-strip';
import { StreakLabel } from '@/features/streak/streak-label';
import { addDays, longDate } from '@/lib/dates';
import { useToday } from '@/lib/use-today';
import { Screen } from '@/ui/screen';

export default function TodayScreen() {
  const { colors } = useTheme();
  const today = useToday();
  const card = useCard(today);

  return (
    <Screen
      title="Today"
      subtitle={longDate(today, today)}
      fullWidth
      actions={
        <>
          <IconButton icon="chevron-left" size={28} iconColor={colors.onSurfaceVariant} accessibilityLabel="Previous day" onPress={() => openDay(addDays(today, -1), today)} style={styles.button} />
          <DayPicker day={today} today={today} onChoose={(day) => openDay(day, today)} />
        </>
      }>
      <DraftNotice today={today} />
      <RoundsBox action={<StreakLabel today={today} />}>
        <RoundsCounter card={card} today={today} />
        <WeekStrip today={today} />
      </RoundsBox>
      <CardRows card={card} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  button: { width: 48, height: 48, margin: 0 },
});
