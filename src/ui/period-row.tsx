// src/ui/period-row.tsx
// The name of a week or month with an arrow on each side to move to the one before or after it.
import { StyleSheet, View } from 'react-native';
import { IconButton, Text } from 'react-native-paper';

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
      <IconButton icon="chevron-left" size={28} accessibilityLabel={previousLabel} onPress={() => onMove(-1)} style={styles.button} />
      <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.title}>
        {title}
      </Text>
      <IconButton icon="chevron-right" size={28} disabled={nextLabel === null} accessibilityLabel={nextLabel ?? 'Later days cannot be opened yet'} onPress={() => onMove(1)} style={styles.button} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  button: { width: 48, height: 48, margin: 0 },
  title: { flex: 1, fontSize: 18, lineHeight: 24, fontWeight: '600', textAlign: 'center' },
});
