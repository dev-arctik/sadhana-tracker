// src/features/devotees/devotee-row.tsx
// One devotee in the list: photo, name, whether there is a new comment, the mala streak, and the rounds of seven days. The letters of the days stand above all rows.
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Icon, Text, TouchableRipple, useTheme } from 'react-native-paper';

import { DayMark } from '@/features/card/day-mark';
import { dayState } from '@/features/card/summary';
import { PersonPhoto } from '@/features/people/person-photo';
import { sayDays } from '@/features/people/words';
import { shortWeekday } from '@/lib/dates';
import { radius, SIDE, space } from '@/ui/theme';

import type { DevoteeEntry } from './rules';
import { sayBoxes, sayLastCard } from './words';

const PHOTO = 40;
const BOX = 24;

// The last day is today. All others have one letter, because the boxes below are narrow.
export function DayLetters({ days }: { days: string[] }) {
  const { colors } = useTheme();
  const last = days.length - 1;

  return (
    <View importantForAccessibility="no-hide-descendants" style={styles.letters}>
      {days.map((day, index) => (
        <Text key={day} variant="labelMedium" numberOfLines={1} maxFontSizeMultiplier={1.1} style={[styles.letter, { color: index === last ? colors.onSurface : colors.onSurfaceVariant }, index === last && styles.today]}>
          {index === last ? 'Today' : shortWeekday(day)[0]}
        </Text>
      ))}
    </View>
  );
}

type Props = { entry: DevoteeEntry; days: string[]; today: string; onPress: () => void };

export function DevoteeRow({ entry: { links, devotee, hasNews }, days, today, onPress }: Props) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const { person } = links[0];
  const lastCard = devotee && sayLastCard(devotee, days, today);
  const streak = devotee && devotee.streak > 0 ? devotee.streak : null;
  // Then the name has its own line, so what stands next to it does not squeeze it.
  const isTight = fontScale > 1.3 || (hasNews && lastCard !== null);
  const spoken = [person.name, hasNews && 'New comment', streak && `Mala streak ${sayDays(streak)}`, lastCard, devotee && sayBoxes(devotee, days)];

  return (
    <TouchableRipple accessibilityRole="button" accessibilityLabel={spoken.filter(Boolean).join('. ')} onPress={onPress}>
      <View style={[styles.row, { borderColor: colors.outlineVariant }]}>
        <PersonPhoto person={person} size={PHOTO} />
        <View style={styles.words}>
          <View style={!isTight && styles.top}>
            <Text variant="bodyLarge" style={[styles.name, !isTight && styles.beside]}>{person.name}</Text>
            <View style={styles.facts}>
              {hasNews && <Text variant="labelMedium" style={[styles.news, { backgroundColor: colors.primary, color: colors.onPrimary }]}>New comment</Text>}
              {streak && (
                <View style={styles.streak}>
                  <Icon source="fire" size={20} color={colors.tertiary} />
                  <Text variant="titleSmall">{streak}</Text>
                </View>
              )}
              {lastCard && <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>{lastCard}</Text>}
            </View>
          </View>
          {devotee && (
            <View style={styles.boxes}>
              {days.map((day) => (
                <DayMark key={day} wide state={dayState(devotee.rounds[day])} size={BOX * Math.min(1.4, Math.max(1, fontScale))} label={String(devotee.rounds[day]?.rounds ?? '')} />
              ))}
            </View>
          )}
        </View>
      </View>
    </TouchableRipple>
  );
}

const styles = StyleSheet.create({
  letters: { flexDirection: 'row', gap: space.xs, paddingLeft: SIDE + PHOTO + space.m, paddingRight: SIDE, paddingBottom: space.xs },
  letter: { flex: 1, textAlign: 'center' },
  today: { fontWeight: '700' },
  row: { borderTopWidth: 1, paddingHorizontal: SIDE, paddingVertical: space.s, flexDirection: 'row', alignItems: 'center', gap: space.m },
  words: { flex: 1, gap: space.xs },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  name: { fontWeight: '500' },
  beside: { flex: 1 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.s },
  news: { borderRadius: radius.medium, overflow: 'hidden', paddingHorizontal: space.s, paddingVertical: space.xs },
  streak: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  boxes: { flexDirection: 'row', gap: space.xs },
});
