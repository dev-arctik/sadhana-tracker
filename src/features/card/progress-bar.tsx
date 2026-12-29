// src/features/card/progress-bar.tsx
// The bar for the daily goal: blue while rounds are left, marigold when the person's own goal is reached.
import { StyleSheet, View } from 'react-native';

import { radius, useAppTheme } from '@/ui/theme';

import { goalMet } from './summary';
import type { Card } from './types';

export function ProgressBar({ card }: { card: Card }) {
  const { colors } = useAppTheme();
  const part = Math.min(1, (card.rounds ?? 0) / card.malaGoal);

  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.bar, { backgroundColor: colors.surfaceVariant }]}>
      <View style={[styles.bar, { width: `${part * 100}%`, backgroundColor: goalMet(card) ? colors.goalMet : colors.primary }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { height: 12, borderRadius: radius.full, overflow: 'hidden' },
});
