// src/features/devotees/day-card.tsx
// Everything a devotee filled in for one day, also notes, links and times. A guide can only read it, so nothing here can be changed.
import { StyleSheet, View } from 'react-native';
import { Icon, Text, useTheme } from 'react-native-paper';

import { CardLines, type Line, linesOf } from '@/features/card/card-lines';
import { ITEM_NAMES, ITEMS } from '@/features/card/items';
import { goalMet, isFilled } from '@/features/card/summary';
import type { Card } from '@/features/card/types';
import { longDate } from '@/lib/dates';
import { useIs24Hour } from '@/lib/use-24-hour';
import { space } from '@/ui/theme';

import { NO_DAY, NO_DAY_COMMENT } from './words';

// Of a devotee the goal of the day is known too.
function roundsLines({ rounds, malaGoal }: Card): Line[] {
  if (rounds === null) return [];
  return [{ text: `${rounds} of ${malaGoal} rounds${goalMet({ rounds, malaGoal }) ? ', goal met' : ''}` }];
}

const toItems = (card: Card, is24: boolean) =>
  ITEM_NAMES.map((item) => ({ ...ITEMS[item], lines: item === 'rounds' ? roundsLines(card) : linesOf(item, card, is24) })).filter(({ lines }) => lines.length > 0);

export function DayCard({ card, today }: { card: Card; today: string }) {
  const { colors } = useTheme();
  const is24 = useIs24Hour();
  const quiet = { color: colors.onSurfaceVariant };

  return (
    <View style={styles.day}>
      <Text variant="titleMedium" accessibilityRole="header" accessibilityLiveRegion="polite">{longDate(card.date, today)}</Text>
      {!isFilled(card) && (
        <View>
          <Text variant="bodyLarge">{NO_DAY}</Text>
          <Text variant="bodyLarge" style={quiet}>{NO_DAY_COMMENT}</Text>
        </View>
      )}
      {toItems(card, is24).map(({ icon, title, lines }) => (
        <View key={title} style={styles.item}>
          <Icon source={icon} size={24} color={colors.primary} />
          <View style={styles.words}>
            <Text variant="bodyLarge" style={styles.title}>{title}</Text>
            <CardLines lines={lines} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  day: { gap: space.m },
  item: { flexDirection: 'row', gap: space.l },
  words: { flex: 1, gap: space.xs },
  title: { fontWeight: '500' },
});
