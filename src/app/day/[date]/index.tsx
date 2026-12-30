// src/app/day/[date]/index.tsx
// The card of one earlier day. Rounds open for correction with a button, so an old day is not changed by accident.
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Divider, Text, useTheme } from 'react-native-paper';

import { CardRows } from '@/features/card/card-rows';
import { DayPicker } from '@/features/card/day-picker';
import { ProgressBar } from '@/features/card/progress-bar';
import { RoundsBox } from '@/features/card/rounds-box';
import { RoundsCounter } from '@/features/card/rounds-counter';
import { sayRounds } from '@/features/card/summary';
import { useCard } from '@/features/card/use-card';
import { type CardDay, withCardDate } from '@/features/card/with-card-date';
import { OwnComments } from '@/features/comments/own-comments';
import { useUnsent } from '@/features/comments/unsent';
import { DayNotice } from '@/features/sync/notices';
import { longDate } from '@/lib/dates';
import { AppButton } from '@/ui/app-button';
import { Page } from '@/ui/page';
import { space } from '@/ui/theme';

function PastDayScreen({ date, today }: CardDay) {
  const { colors } = useTheme();
  const card = useCard(date);
  const [correcting, setCorrecting] = useState(false);
  const { hold, question } = useUnsent();

  // Takes the place of the day shown now, so Back always returns to the tab it was opened from.
  const choose = (day: string) => (day === today ? router.dismissTo('/') : router.replace({ pathname: '/day/[date]', params: { date: day } }));

  return (
    <Page title={longDate(date, today)} fullWidth action={<DayPicker day={date} today={today} onChoose={choose} />}>
      <View style={styles.top}>
        <DayNotice date={date} />
        <RoundsBox
          action={
            <AppButton label={correcting ? 'Done' : card.rounds === null ? 'Add' : 'Correct'} onPress={() => setCorrecting(!correcting)} style={styles.button} />
          }>
          {correcting ? (
            <RoundsCounter card={card} today={today} />
          ) : (
            <>
              <View style={styles.numbers}>
                {card.rounds !== null && <Text variant="displayMedium">{card.rounds}</Text>}
                <Text variant="bodyLarge" style={[styles.goal, { color: colors.onSurfaceVariant }]}>{card.rounds === null ? `Goal ${card.malaGoal} rounds` : `of ${card.malaGoal} rounds`}</Text>
                <Text variant="titleMedium">{sayRounds(card, 'short')}</Text>
              </View>
              <ProgressBar card={card} />
            </>
          )}
        </RoundsBox>
        <OwnComments day={date} hold={hold} />
      </View>
      <Divider style={styles.divider} />
      <CardRows card={card} />
      {question}
    </Page>
  );
}

export default withCardDate(PastDayScreen);

const styles = StyleSheet.create({
  top: { gap: space.l },
  // Takes back its own space, so the box keeps the height it has on the Today tab.
  button: { marginVertical: -space.m, marginRight: -space.m },
  numbers: { flexDirection: 'row', alignItems: 'baseline', gap: space.s },
  goal: { flex: 1 },
  divider: { marginTop: space.l, marginBottom: space.s },
});
