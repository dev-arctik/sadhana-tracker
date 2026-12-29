// src/features/people/points.tsx
// The three things a mentor or counsellor can do, as a list. The words about old days are bold, because they surprise people most.
import { StyleSheet, View } from 'react-native';
import { Icon, Text, useTheme } from 'react-native-paper';

import { space } from '@/ui/theme';

import { POINTS } from './words';

export function Points({ title, side, header }: { title: string; side: keyof typeof POINTS; header?: boolean }) {
  const { colors } = useTheme();

  return (
    <View style={styles.list}>
      <Text variant={header ? 'titleMedium' : 'bodyLarge'} accessibilityRole={header ? 'header' : undefined}>{title}</Text>
      {POINTS[side].map(([text, bold]) => (
        <View key={text} accessible accessibilityLabel={`${text}${bold ?? ''}`} style={styles.point}>
          <Icon source="check" size={24} color={colors.primary} />
          <Text variant="bodyLarge" style={styles.text}>
            {text}
            {bold && <Text variant="bodyLarge" style={styles.bold}>{bold}</Text>}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.m },
  point: { flexDirection: 'row', gap: space.m },
  text: { flex: 1 },
  bold: { fontWeight: '700' },
});
