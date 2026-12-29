// src/ui/text-field.tsx
// A text field with its question written above it, as in the design. It shows what is wrong with it, and how many letters are left once that matters.
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, TextInput, useTheme } from 'react-native-paper';

import { letters } from '@/lib/letters';

import { FieldLabel } from './field-label';
import { radius, space } from './theme';

// The counter would only distract while there is plenty of room.
const NEARLY_FULL = 0.9;

type Props = Pick<ComponentProps<typeof TextInput>, 'onChangeText' | 'placeholder' | 'multiline' | 'keyboardType' | 'autoCapitalize' | 'autoComplete' | 'autoFocus'> & {
  label: string;
  value: string;
  // The most letters that can be saved.
  max: number;
  // What is wrong with this field. The page writes it above Save, and here the screen reader says it.
  problem?: string | null;
  // A line under the field that says what it is for.
  hint?: string;
};

export function TextField({ label, max, problem, hint, ...input }: Props) {
  const { colors } = useTheme();
  const count = letters(input.value.trim());
  const isTooLong = count > max;
  const wrong = isTooLong || Boolean(problem);
  // A label that is a question already ends with its own mark.
  const spoken = problem ? `${label}${label.endsWith('?') ? '' : '.'} ${problem}` : label;

  return (
    <View style={styles.box}>
      <FieldLabel label={label} wrong={wrong} />
      {/* 0 takes away the library's own limit, so typed text grows with the phone's text size like everything else. */}
      <TextInput mode="outlined" maxFontSizeMultiplier={0} accessibilityLabel={spoken} error={wrong} outlineStyle={styles.outline} style={input.multiline && styles.tall} contentStyle={input.multiline && styles.tallText} {...input} />
      {hint && <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>{hint}</Text>}
      {count >= max * NEARLY_FULL && (
        <Text variant="bodyMedium" accessibilityLabel={`${count} of ${max} letters`} style={[styles.counter, { color: isTooLong ? colors.error : colors.onSurfaceVariant }]}>
          {`${count} / ${max}`}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: space.s },
  outline: { borderRadius: radius.medium },
  // Without a line height of its own, the lines of a long note stand too close together.
  tall: { minHeight: 120, lineHeight: 24 },
  tallText: { paddingTop: space.l, paddingBottom: space.l },
  counter: { textAlign: 'right' },
});
