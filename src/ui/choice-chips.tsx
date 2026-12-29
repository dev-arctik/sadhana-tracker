// src/ui/choice-chips.tsx
// A row of a few quick choices, such as 15 min or 1 h. The chosen one is filled in.
import { StyleSheet, View } from 'react-native';
import { Text, TouchableRipple, useTheme } from 'react-native-paper';

type Props<Value> = { choices: { value: Value; label: string }[]; value: Value | null; onChoose: (value: Value) => void };

export function ChoiceChips<Value extends string | number>({ choices, value, onChoose }: Props<Value>) {
  const { colors } = useTheme();

  return (
    <View style={styles.row}>
      {choices.map((choice) => {
        const chosen = choice.value === value;
        const colour = chosen ? colors.secondaryContainer : colors.outline;
        return (
          <TouchableRipple
            key={choice.value}
            borderless
            accessibilityRole="button"
            accessibilityState={{ selected: chosen }}
            onPress={() => onChoose(choice.value)}
            style={[styles.chip, { borderColor: colour, backgroundColor: chosen ? colors.secondaryContainer : colors.background }]}>
            <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.label, chosen && { color: colors.onSecondaryContainer }]}>
              {choice.label}
            </Text>
          </TouchableRipple>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  chip: { flex: 1, minHeight: 48, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  label: { fontSize: 15, lineHeight: 20, fontWeight: '500' },
});
