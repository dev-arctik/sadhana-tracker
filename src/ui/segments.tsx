// src/ui/segments.tsx
// Switches one screen between a few views, such as Week and Month. The chosen part is filled in.
import { StyleSheet, View } from 'react-native';
import { Text, TouchableRipple, useTheme } from 'react-native-paper';

type Props<Value> = { choices: { value: Value; label: string }[]; value: Value; onChoose: (value: Value) => void };

export function Segments<Value extends string>({ choices, value, onChoose }: Props<Value>) {
  const { colors } = useTheme();

  return (
    <View style={[styles.row, { borderColor: colors.outline }]}>
      {choices.map((choice, index) => {
        const chosen = choice.value === value;
        return (
          <TouchableRipple
            key={choice.value}
            accessibilityRole="button"
            accessibilityState={{ selected: chosen }}
            onPress={() => onChoose(choice.value)}
            style={[styles.part, index > 0 && { borderLeftWidth: 1, borderColor: colors.outline }, chosen && { backgroundColor: colors.secondaryContainer }]}>
            <Text style={[styles.label, chosen && { color: colors.onSecondaryContainer }]}>{choice.label}</Text>
          </TouchableRipple>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', borderWidth: 1, borderRadius: 25, overflow: 'hidden' },
  part: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  label: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
});
