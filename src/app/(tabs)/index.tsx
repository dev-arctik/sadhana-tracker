// src/app/(tabs)/index.tsx
// Today tab: the daily card of the current sadhana day with the mala streak, and a way to open earlier days.
import { IconButton, useTheme } from 'react-native-paper';

import { CardRows } from '@/features/card/card-rows';
import { DayPicker } from '@/features/card/day-picker';
import { DraftNotice } from '@/features/card/draft-notice';
import { openDay } from '@/features/card/open-day';
import { RoundsBox } from '@/features/card/rounds-box';
import { RoundsCounter } from '@/features/card/rounds-counter';
import { useCard } from '@/features/card/use-card';
import { WeekStrip } from '@/features/card/week-strip';
import { NewsRow } from '@/features/comments/news-row';
import { OwnComments } from '@/features/comments/own-comments';
import { GuideOffer } from '@/features/people/guide-offer';
import { ReminderNote, ReminderOffer } from '@/features/reminder/reminder-box';
import { isOffered } from '@/features/reminder/reminders';
import { useReminder } from '@/features/reminder/use-reminder';
import { StreakLabel } from '@/features/streak/streak-label';
import { DayNotice, SyncNotice } from '@/features/sync/notices';
import { UpdateOnToday } from '@/features/update/update-window';
import { addDays, longDate } from '@/lib/dates';
import { useToday } from '@/lib/use-today';
import { Screen } from '@/ui/screen';
import { iconButton } from '@/ui/theme';

export default function TodayScreen() {
  const { colors } = useTheme();
  const today = useToday();
  const card = useCard(today);
  const reminder = useReminder();

  return (
    <Screen
      title="Today"
      subtitle={longDate(today, today)}
      fullWidth
      actions={
        <>
          <IconButton icon="chevron-left" size={24} iconColor={colors.onSurfaceVariant} accessibilityLabel="Previous day" onPress={() => openDay(addDays(today, -1), today)} style={iconButton} />
          <DayPicker day={today} today={today} onChoose={(day) => openDay(day, today)} />
        </>
      }>
      <DraftNotice today={today} />
      <SyncNotice />
      <DayNotice date={today} />
      <NewsRow today={today} />
      <RoundsBox action={<StreakLabel today={today} />}>
        <RoundsCounter card={card} today={today} />
        <WeekStrip today={today} />
      </RoundsBox>
      <OwnComments key={today} day={today} silent />
      <CardRows card={card} />
      {/* One offer at a time. The note takes the place of the offer that was just used, because the person is looking there. */}
      <ReminderNote />
      {isOffered(reminder, today) ? <ReminderOffer /> : !reminder?.isJustOn && <GuideOffer />}
      <UpdateOnToday />
    </Screen>
  );
}
