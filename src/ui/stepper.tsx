// src/ui/stepper.tsx
// A large number with a minus and a plus button. Touching the number opens a small window to type it, which is quicker for large values.
import { type ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { IconButton, TouchableRipple, useTheme } from 'react-native-paper';

import { NumberDialog, type NumberQuestion } from './number-dialog';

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
  const [typing, setTyping] = useState(false);
  const button = { width: size, height: size, borderRadius: size / 2, margin: 0 };

  return (
    <View style={styles.row}>
      <IconButton icon="minus" size={24} accessibilityLabel={lessLabel} onPress={onLess} style={button} containerColor={colors.secondaryContainer} iconColor={colors.onSecondaryContainer} />
      <TouchableRipple borderless accessibilityRole="button" accessibilityLabel={valueLabel} accessibilityHint="Opens a window to type the number" accessibilityLiveRegion="polite" onPress={() => setTyping(true)} style={styles.value}>
        <View style={styles.center}>{children}</View>
      </TouchableRipple>
      <IconButton icon="plus" size={24} accessibilityLabel={moreLabel} onPress={onMore} style={button} containerColor={colors.primary} iconColor={colors.onPrimary} />
      {typing && <NumberDialog {...question} onClose={() => setTyping(false)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  value: { flex: 1, borderRadius: 16, minHeight: 56, justifyContent: 'center' },
  center: { alignItems: 'center' },
});
