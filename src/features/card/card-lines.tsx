// src/features/card/card-lines.tsx
// Everything that was filled in for one part of a card, line by line, with notes in full and links to open. For cards of other people, so nothing can be changed.
import { openURL } from 'expo-linking';
import { StyleSheet } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { space } from '@/ui/theme';

import type { ItemName } from './items';
import { isWebLink } from './limits';
import { sayHearing, sayPhoneWaste, sayReading, sayRoundCount, saySeva, sayTimes } from './summary';
import type { CardValues } from './types';

export type Line = { text: string; link?: boolean };

const line = (text: string | null): Line[] => (text ? [{ text }] : []);

// Each entry has its own lines, and what was not filled in is left out.
export function linesOf(item: ItemName, card: CardValues, is24: boolean): Line[] {
  const { rounds, reading, hearing, seva, noSeva, phoneWasteMinutes } = card;
  if (item === 'rounds') return line(rounds === null ? null : sayRoundCount(rounds));
  if (item === 'reading') return reading.flatMap((entry) => line(sayReading([entry])));
  if (item === 'hearing') return hearing.flatMap((entry) => [...line(sayHearing([{ ...entry, notes: null, link: null }])), ...line(entry.notes), ...(entry.link ? [{ text: entry.link, link: isWebLink(entry.link) }] : [])]);
  if (item === 'seva') return noSeva ? line('None') : seva.flatMap((entry) => line(saySeva([entry])));
  return line(item === 'times' ? sayTimes(card, is24) : sayPhoneWaste(phoneWasteMinutes));
}

export function CardLines({ lines }: { lines: Line[] }) {
  const { colors } = useTheme();

  return lines.map(({ text, link }, index) =>
    link ? (
      <Text key={index} variant="bodyMedium" accessibilityRole="link" onPress={() => void openURL(text).catch(console.error)} style={[styles.link, { color: colors.primary }]}>{text}</Text>
    ) : (
      <Text key={index} variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>{text}</Text>
    ),
  );
}

const styles = StyleSheet.create({
  // High enough to be touched without a mistake.
  link: { textDecorationLine: 'underline', paddingVertical: space.m },
});
