// src/ui/stepper.tsx
// A large number with a minus and a plus button. Touching the number opens a small window to type it, which is quicker for large values.
import { type ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { IconButton, TouchableRipple, useTheme } from 'react-native-paper';

import { NumberDialog, type NumberQuestion } from './number-dialog';
import { radius, space } from './theme';

type Props = {
  children: ReactNode;
  // Read aloud by the screen reader for the number in the middle.
  valueLabel: string;
  lessLabel: string;
  moreLabel: string;
  onLess: () => void;
  onMore: () => void;
  question: NumberQuestion;
  size?: number;
};

export function Stepper({ children, valueLabel, lessLabel, moreLabel, onLess, onMore, question, size = 56 }: Props) {
  const { colors } = useTheme();
  // The question as it was when the window opened. A new day may start while the window is open, and the number still belongs to the old one.
  const [asked, setAsked] = useState<NumberQuestion | null>(null);
  const button = { width: size, height: size, borderRadius: radius.full, margin: 0 };

  return (
    <View style={styles.row}>
      <IconButton icon="minus" size={24} accessibilityLabel={lessLabel} onPress={onLess} style={button} containerColor={colors.secondaryContainer} iconColor={colors.onSecondaryContainer} />
      <TouchableRipple borderless accessibilityRole="button" accessibilityLabel={valueLabel} accessibilityHint="Opens a window to type the number" accessibilityLiveRegion="polite" onPress={() => setAsked(question)} style={styles.value}>
        <View style={styles.center}>{children}</View>
      </TouchableRipple>
      <IconButton icon="plus" size={24} accessibilityLabel={moreLabel} onPress={onMore} style={button} containerColor={colors.primary} iconColor={colors.onPrimary} />
      {asked && <NumberDialog {...asked} onClose={() => setAsked(null)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.s },
  value: { flex: 1, borderRadius: radius.large, minHeight: 56, justifyContent: 'center' },
  center: { alignItems: 'center' },
});
