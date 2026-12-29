// src/features/people/person-row.tsx
// One person in a list: photo, name, up to three short lines, and either an arrow that opens them or a button.
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Icon, Text, TouchableRipple, useTheme } from 'react-native-paper';

import { AppButton } from '@/ui/app-button';
import { SIDE, space, TOUCH } from '@/ui/theme';

import { PersonPhoto } from './person-photo';

type Props = {
  person: { id: string; name: string };
  lines: (string | null)[];
  streak?: string | null;
  locked?: boolean;
  onPress?: () => void;
  button?: { label: string; spokenLabel: string; busy?: boolean; onPress: () => void };
};

// From this text size on, a button beside the name would leave no room for the name.
const LARGE = 1.3;

export function PersonRow({ person, lines, streak, locked, onPress, button }: Props) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const known = lines.filter((line) => line !== null);
  const below = fontScale > LARGE;

  const words = (
    <View style={styles.words}>
      <Text variant="bodyLarge" style={styles.name}>{person.name}</Text>
      {known.map((line) => (
        <Text key={line} variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>{line}</Text>
      ))}
      {streak && (
        <View style={styles.streak}>
          <Icon source="fire" size={16} color={colors.tertiary} />
          <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>{streak}</Text>
        </View>
      )}
    </View>
  );
  const spoken = [person.name, ...known, streak && `Mala streak ${streak}`].filter(Boolean).join('. ');

  if (button) {
    return (
      <View style={[styles.row, below && styles.wrap]}>
        <View accessible accessibilityLabel={spoken} style={styles.person}>
          <PersonPhoto person={person} />
          {words}
        </View>
        <AppButton {...button} look="outlined" style={below && styles.below} />
      </View>
    );
  }
  return (
    <TouchableRipple accessibilityRole="button" accessibilityLabel={spoken} onPress={onPress}>
      <View style={styles.row}>
        <PersonPhoto person={person} locked={locked} />
        {words}
        <Icon source="chevron-right" size={24} color={colors.onSurfaceVariant} />
      </View>
    </TouchableRipple>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: TOUCH + space.l, paddingHorizontal: SIDE, paddingVertical: space.s, flexDirection: 'row', alignItems: 'center', gap: space.l },
  wrap: { flexDirection: 'column', alignItems: 'stretch', gap: space.s },
  person: { flexGrow: 1, flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: space.l },
  below: { alignSelf: 'flex-start', marginLeft: TOUCH + space.l },
  words: { flex: 1 },
  name: { fontWeight: '500' },
  streak: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
});
