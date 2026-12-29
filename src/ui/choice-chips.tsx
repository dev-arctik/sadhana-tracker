// src/ui/choice-chips.tsx
// A few quick choices, such as 15 min or 1 h. The chosen one is filled in and has a thick border. With large text they take more than one row.
import { StyleSheet, View } from 'react-native';
import { Text, TouchableRipple, useTheme } from 'react-native-paper';

import { radius, space, TOUCH } from './theme';

type Props<Value> = { choices: { value: Value; label: string }[]; value: Value | null; onChoose: (value: Value) => void };

export function ChoiceChips<Value extends string | number>({ choices, value, onChoose }: Props<Value>) {
  const { colors } = useTheme();

  return (
    <View style={styles.row}>
      {choices.map((choice) => {
        const chosen = choice.value === value;
        return (
          <TouchableRipple
            key={choice.value}
            borderless
            accessibilityRole="button"
            accessibilityState={{ selected: chosen }}
            onPress={() => onChoose(choice.value)}
            style={[styles.chip, { borderColor: colors.outline, backgroundColor: colors.background }, chosen && [styles.chosen, { borderColor: colors.primary, backgroundColor: colors.secondaryContainer }]]}>
            <Text variant="labelLarge" style={chosen && { color: colors.onSecondaryContainer }}>
              {choice.label}
            </Text>
          </TouchableRipple>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  chip: { flexGrow: 1, minWidth: 64, minHeight: TOUCH, borderRadius: radius.medium, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.s },
  // The space gets smaller by as much as the border grows, so nothing moves.
  chosen: { borderWidth: 2, paddingHorizontal: space.s - 1 },
});
