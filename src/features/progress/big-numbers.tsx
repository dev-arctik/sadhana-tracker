// src/features/progress/big-numbers.tsx
// Large numbers with a line of explanation below each, next to each other. With large text they go below each other.
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

export function BigNumbers({ numbers }: { numbers: { value: string; label: string }[] }) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();

  return (
    <View style={styles.row}>
      {numbers.map(({ value, label }) => (
        <View key={label} accessible accessibilityLabel={`${label}: ${value === '–' ? 'nothing filled in' : value}`} style={[styles.one, { minWidth: 150 * fontScale }]}>
          <Text style={styles.value}>{value}</Text>
          <Text style={[styles.label, { color: colors.onSurfaceVariant }]}>{label}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  one: { flex: 1 },
  value: { fontSize: 32, lineHeight: 38, fontWeight: '600' },
  label: { fontSize: 14, lineHeight: 19 },
});
