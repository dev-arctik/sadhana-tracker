// src/features/streak/streak-label.tsx
// The flame with the length of the mala streak: small in the rounds box on the Today tab, large at the top of the Progress tab.
import { StyleSheet, View } from 'react-native';
import { Icon, Text, useTheme } from 'react-native-paper';

import { useAllRounds } from '@/features/card/use-card';
import { space } from '@/ui/theme';

import { malaStreak, sayStreak } from './streak';

export function StreakLabel({ today, large }: { today: string; large?: boolean }) {
  const { colors } = useTheme();
  const streak = malaStreak(useAllRounds(), today);

  return (
    <View style={styles.row}>
      <Icon source="fire" size={large ? 28 : 20} color={streak === 0 ? colors.onSurfaceVariant : colors.tertiary} />
      <Text variant={large ? 'titleLarge' : 'titleMedium'}>{sayStreak(streak)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
});
