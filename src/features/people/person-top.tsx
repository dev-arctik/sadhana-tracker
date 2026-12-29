// src/features/people/person-top.tsx
// The top of every page about one person: large photo, name, what they are, and the mala streak when there is one.
import { StyleSheet, View } from 'react-native';
import { Icon, Text, useTheme } from 'react-native-paper';

import { radius, space } from '@/ui/theme';

import { PersonPhoto } from './person-photo';
import { sayDays } from './words';

type Props = { person: { id: string; name: string }; lines: (string | null)[]; streak?: number | null; locked?: boolean };

export function PersonTop({ person, lines, streak, locked }: Props) {
  const { colors } = useTheme();

  return (
    <>
      <View style={styles.top}>
        <PersonPhoto person={person} size={160} locked={locked} />
        <View style={styles.words}>
          <Text variant="headlineMedium" accessibilityRole="header" style={styles.centre}>{person.name}</Text>
          {lines.filter((line) => line !== null).map((line) => (
            <Text key={line} variant="bodyLarge" style={[styles.centre, { color: colors.onSurfaceVariant }]}>{line}</Text>
          ))}
        </View>
      </View>
      {/* Without a streak nothing is said, so a missed day is never announced. */}
      {Boolean(streak) && (
        <View accessible accessibilityLabel={`Mala streak. ${sayDays(streak!)}`} style={[styles.streak, { backgroundColor: colors.elevation.level2 }]}>
          <Text variant="titleMedium">Mala streak</Text>
          <View style={styles.days}>
            <Icon source="fire" size={36} color={colors.tertiary} />
            <Text variant="headlineLarge" style={styles.shrink}>{sayDays(streak!)}</Text>
          </View>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  top: { alignItems: 'center', gap: space.l },
  words: { gap: space.xs, alignSelf: 'stretch' },
  centre: { textAlign: 'center' },
  streak: { borderRadius: radius.extraLarge, padding: space.l, gap: space.s },
  days: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  shrink: { flexShrink: 1 },
});
