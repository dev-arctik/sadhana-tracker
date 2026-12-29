// src/ui/period-row.tsx
// The name of a week or month with an arrow on each side to move to the one before or after it.
import { StyleSheet, View } from 'react-native';
import { IconButton, Text } from 'react-native-paper';

import { iconButton, space } from './theme';

// One back or one forward. The screen counts it from its newest state, so quick taps in a row are all counted.
export type Step = -1 | 1;

type Props = {
  title: string;
  previousLabel: string;
  // Null switches the arrow off, because the future cannot be opened.
  nextLabel: string | null;
  onMove: (step: Step) => void;
};

export function PeriodRow({ title, previousLabel, nextLabel, onMove }: Props) {
  return (
    <View style={styles.row}>
      <IconButton icon="chevron-left" size={24} accessibilityLabel={previousLabel} onPress={() => onMove(-1)} style={iconButton} />
      <Text variant="titleMedium" accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.title}>
        {title}
      </Text>
      <IconButton icon="chevron-right" size={24} disabled={nextLabel === null} accessibilityLabel={nextLabel ?? 'Later days cannot be opened yet'} onPress={() => onMove(1)} style={iconButton} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  title: { flex: 1, textAlign: 'center' },
});
