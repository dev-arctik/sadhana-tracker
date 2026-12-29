// src/ui/text-field.tsx
// A text field with its question written above it, as in the design. It shows what is wrong with it, and how many letters are left once that matters.
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, TextInput, useTheme } from 'react-native-paper';

import { letters } from '@/lib/letters';

import { FieldLabel } from './field-label';

// The counter would only distract while there is plenty of room.
const NEARLY_FULL = 0.9;

type Props = Pick<ComponentProps<typeof TextInput>, 'onChangeText' | 'placeholder' | 'multiline' | 'keyboardType' | 'autoCapitalize' | 'autoFocus'> & {
  label: string;
  value: string;
  // The most letters that can be saved.
  max: number;
  // What is wrong with this field. The page writes it above Save, and here the screen reader says it.
  problem?: string | null;
};

export function TextField({ label, max, problem, ...input }: Props) {
  const { colors } = useTheme();
  const count = letters(input.value.trim());
  const isTooLong = count > max;
  const wrong = isTooLong || Boolean(problem);

  return (
    <View style={styles.box}>
      <FieldLabel label={label} wrong={wrong} />
      <TextInput mode="outlined" accessibilityLabel={problem ? `${label}. ${problem}` : label} error={wrong} outlineStyle={styles.outline} style={[styles.input, input.multiline && styles.tall]} contentStyle={input.multiline && styles.tallText} {...input} />
      {count >= max * NEARLY_FULL && (
        <Text accessibilityLabel={`${count} of ${max} letters`} style={[styles.counter, { color: isTooLong ? colors.error : colors.onSurfaceVariant }]}>
          {`${count} / ${max}`}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 6 },
  outline: { borderRadius: 12 },
  input: { fontSize: 16 },
  tall: { minHeight: 116 },
  tallText: { paddingTop: 14, paddingBottom: 14 },
  counter: { fontSize: 14, lineHeight: 19, textAlign: 'right' },
});
