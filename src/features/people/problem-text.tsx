// src/features/people/problem-text.tsx
// Says above the buttons of a page or a window what went wrong. The screen reader says it at once.
import { Text, useTheme } from 'react-native-paper';

export function ProblemText({ text }: { text: string | null }) {
  const { colors } = useTheme();
  return text && <Text variant="bodyLarge" accessibilityLiveRegion="assertive" style={{ color: colors.error }}>{text}</Text>;
}
