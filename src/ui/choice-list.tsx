// src/ui/choice-list.tsx
// Rows with a mark in front: a list of which one can be chosen, or one single yes or no. The whole row is one button for the finger and for the screen reader.
import { StyleSheet, View } from 'react-native';
import { Icon, Text, TouchableRipple, useTheme } from 'react-native-paper';

import { SIDE, space, TOUCH } from './theme';

type Choice = { label: string; chosen: boolean; onPress: () => void; disabled?: boolean };

const ICONS = {
  radio: ['radiobox-marked', 'radiobox-blank'],
  checkbox: ['checkbox-marked', 'checkbox-blank-outline'],
} as const;

function Row({ role, label, chosen, onPress, disabled }: Choice & { role: keyof typeof ICONS }) {
  const { colors } = useTheme();
  const [marked, blank] = ICONS[role];

  return (
    <TouchableRipple accessibilityRole={role} accessibilityState={{ checked: chosen, disabled }} accessibilityLabel={label} disabled={disabled} onPress={onPress}>
      <View style={styles.row}>
        <Icon source={chosen ? marked : blank} size={24} color={chosen ? colors.primary : colors.onSurfaceVariant} />
        <Text variant="bodyLarge" style={styles.label}>{label}</Text>
      </View>
    </TouchableRipple>
  );
}

export function CheckRow(choice: Choice) {
  return (
    <View style={styles.list}>
      <Row role="checkbox" {...choice} />
    </View>
  );
}

export function ChoiceList({ choices }: { choices: Choice[] }) {
  return (
    <View accessibilityRole="radiogroup" style={styles.list}>
      {choices.map((choice) => (
        <Row key={choice.label} role="radio" {...choice} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  // The row has side space of its own, so the page's side space is taken back.
  list: { marginHorizontal: -SIDE },
  row: { minHeight: TOUCH, paddingHorizontal: SIDE, paddingVertical: space.s, flexDirection: 'row', alignItems: 'center', gap: space.l },
  label: { flex: 1 },
});
