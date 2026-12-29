// src/ui/note.tsx
// A short message in a quiet box, for something the person should know that is not their mistake. The screen reader says it when it appears.
import { StyleSheet } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { radius, space } from './theme';

export function Note({ text }: { text: string }) {
  const { colors } = useTheme();

  return (
    <Text variant="bodyLarge" accessibilityLiveRegion="polite" style={[styles.note, { backgroundColor: colors.secondaryContainer, color: colors.onSecondaryContainer }]}>
      {text}
    </Text>
  );
}

const styles = StyleSheet.create({
  note: { borderRadius: radius.medium, paddingHorizontal: space.l, paddingVertical: space.m },
});
