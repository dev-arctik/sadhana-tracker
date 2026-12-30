// src/features/devotees/day-card.tsx
// Everything a devotee filled in for one day, also notes, links and times. A guide can only read it, so nothing here can be changed.
import { openURL } from 'expo-linking';
import { StyleSheet, View } from 'react-native';
import { Icon, Text, useTheme } from 'react-native-paper';

import { ITEMS } from '@/features/card/items';
import { isWebLink } from '@/features/card/limits';
import { goalMet, isFilled, sayHearing, sayPhoneWaste, sayReading, saySeva, sayTimes } from '@/features/card/summary';
import type { Card } from '@/features/card/types';
import { longDate } from '@/lib/dates';
import { useIs24Hour } from '@/lib/use-24-hour';
import { space } from '@/ui/theme';

import { NO_DAY, NO_DAY_COMMENT } from './words';

type Line = { text: string; link?: boolean };
type Item = { icon: string; title: string; lines: Line[] };

const line = (text: string | null): Line[] => (text ? [{ text }] : []);

// Each entry has its own lines, and what was not filled in is left out.
function toItems(card: Card, is24: boolean): Item[] {
  const { rounds, malaGoal, reading, hearing, seva, noSeva, phoneWasteMinutes } = card;
  return [
    { icon: 'circle-double', title: 'Mala rounds', lines: line(rounds === null ? null : `${rounds} of ${malaGoal} rounds${goalMet(card) ? ', goal met' : ''}`) },
    { ...ITEMS.reading, lines: reading.flatMap((entry) => line(sayReading([entry]))) },
    { ...ITEMS.hearing, lines: hearing.flatMap((entry) => [...line(sayHearing([{ ...entry, notes: null, link: null }])), ...line(entry.notes), ...(entry.link ? [{ text: entry.link, link: isWebLink(entry.link) }] : [])]) },
    { ...ITEMS.seva, lines: noSeva ? line('None') : seva.flatMap((entry) => line(saySeva([entry]))) },
    { ...ITEMS.times, lines: line(sayTimes(card, is24)) },
    { ...ITEMS.phoneWaste, lines: line(sayPhoneWaste(phoneWasteMinutes)) },
  ].filter(({ lines }) => lines.length > 0);
}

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
            {lines.map(({ text, link }, index) =>
              link ? (
                <Text key={index} variant="bodyMedium" accessibilityRole="link" onPress={() => void openURL(text).catch(console.error)} style={[styles.link, { color: colors.primary }]}>{text}</Text>
              ) : (
                <Text key={index} variant="bodyMedium" style={quiet}>{text}</Text>
              ),
            )}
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
  // High enough to be touched without a mistake.
  link: { textDecorationLine: 'underline', paddingVertical: space.m },
});
