// src/features/streak/streak-label.tsx
// The flame with the length of the mala streak, shown at the top of the rounds box on the Today tab.
import { StyleSheet, View } from 'react-native';
import { Icon, Text, useTheme } from 'react-native-paper';

import { useAllRounds } from '@/features/card/use-card';

import { malaStreak, sayStreak } from './streak';

export function StreakLabel({ today }: { today: string }) {
  const { colors } = useTheme();
  const streak = malaStreak(useAllRounds(), today);

  return (
    <View style={styles.row}>
      <Icon source="fire" size={20} color={streak === 0 ? colors.onSurfaceVariant : colors.tertiary} />
      <Text style={styles.text}>{sayStreak(streak)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  text: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
});
