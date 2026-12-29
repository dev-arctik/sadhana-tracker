// src/features/progress/big-numbers.tsx
// Large numbers with a line of explanation below each, next to each other. With large text they go below each other.
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { space } from '@/ui/theme';

export function BigNumbers({ numbers }: { numbers: { value: string; label: string }[] }) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();

  return (
    <View style={styles.row}>
      {numbers.map(({ value, label }) => (
        <View key={label} accessible accessibilityLabel={`${label}: ${value === '–' ? 'nothing filled in' : value}`} style={[styles.one, { minWidth: 150 * fontScale }]}>
          <Text variant="headlineLarge">{value}</Text>
          <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>{label}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.l },
  one: { flex: 1 },
});
