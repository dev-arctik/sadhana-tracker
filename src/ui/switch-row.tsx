// src/ui/switch-row.tsx
// A row with a switch at the end, for something that is on or off at once. The whole row is one switch for the finger and for the screen reader.
import { StyleSheet, View } from 'react-native';
import { Switch, Text, TouchableRipple, useTheme } from 'react-native-paper';

import { SIDE, space, TOUCH } from './theme';

type Props = { label: string; text: string; on: boolean; disabled?: boolean; onPress: () => void };

export function SwitchRow({ label, text, on, disabled, onPress }: Props) {
  const { colors } = useTheme();

  return (
    <TouchableRipple accessibilityRole="switch" accessibilityState={{ checked: on, disabled }} accessibilityLabel={`${label}. ${text}`} disabled={disabled} onPress={onPress} style={styles.wide}>
      <View style={styles.row}>
        <View style={styles.words}>
          <Text variant="bodyLarge" style={styles.title}>{label}</Text>
          <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>{text}</Text>
        </View>
        <View pointerEvents="none" importantForAccessibility="no-hide-descendants">
          <Switch value={on} />
        </View>
      </View>
    </TouchableRipple>
  );
}

const styles = StyleSheet.create({
  wide: { marginHorizontal: -SIDE },
  row: { minHeight: TOUCH, paddingHorizontal: SIDE, paddingVertical: space.s, flexDirection: 'row', alignItems: 'center', gap: space.l },
  words: { flex: 1 },
  title: { fontWeight: '500' },
});
