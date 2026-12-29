// src/features/progress/big-numbers.tsx
// Numbers with a line of explanation below each, next to each other. They are smaller than the streak above them, which leads the page. With large text they go below each other.
// A number without a value is left out, because nothing was filled in yet and 0 would say something else.
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { space } from '@/ui/theme';

export function BigNumbers({ numbers }: { numbers: { value: string | null; label: string }[] }) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const known = numbers.filter(({ value }) => value !== null);

  if (known.length === 0) return null;

  return (
    <View style={styles.row}>
      {known.map(({ value, label }) => (
        <View key={label} accessible accessibilityLabel={`${label}: ${value}`} style={[styles.one, { minWidth: 150 * fontScale }]}>
          <Text variant="titleLarge">{value}</Text>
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
