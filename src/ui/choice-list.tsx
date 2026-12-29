// src/ui/choice-list.tsx
// A list of choices with a round mark in front, of which one can be chosen. The whole row is one button for the finger and for the screen reader.
import { StyleSheet, View } from 'react-native';
import { Icon, Text, TouchableRipple, useTheme } from 'react-native-paper';

type Props = { choices: { label: string; chosen: boolean; onPress: () => void }[] };

export function ChoiceList({ choices }: Props) {
  const { colors } = useTheme();

  return (
    <View accessibilityRole="radiogroup" style={styles.list}>
      {choices.map(({ label, chosen, onPress }) => (
        <TouchableRipple key={label} accessibilityRole="radio" accessibilityState={{ checked: chosen }} accessibilityLabel={label} onPress={onPress}>
          <View style={styles.row}>
            <Icon source={chosen ? 'radiobox-marked' : 'radiobox-blank'} size={24} color={chosen ? colors.primary : colors.onSurfaceVariant} />
            <Text style={styles.label}>{label}</Text>
          </View>
        </TouchableRipple>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  // The row has side space of its own, so the page's side space is taken back.
  list: { marginHorizontal: -24 },
  row: { minHeight: 48, paddingHorizontal: 24, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 16 },
  label: { flex: 1, fontSize: 16, lineHeight: 22 },
});
