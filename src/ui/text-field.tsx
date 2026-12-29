// src/ui/text-field.tsx
// A text field with its question written above it, as in the design.
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, TextInput } from 'react-native-paper';

export function TextField({ label, ...input }: { label: string } & Pick<ComponentProps<typeof TextInput>, 'value' | 'onChangeText' | 'placeholder' | 'multiline' | 'keyboardType' | 'autoCapitalize' | 'autoFocus'>) {
  return (
    <View style={styles.box}>
      <Text style={styles.label}>{label}</Text>
      <TextInput mode="outlined" accessibilityLabel={label} outlineStyle={styles.outline} style={[styles.input, input.multiline && styles.tall]} contentStyle={input.multiline && styles.tallText} {...input} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 6 },
  label: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  outline: { borderRadius: 12 },
  input: { fontSize: 16 },
  tall: { minHeight: 116 },
  tallText: { paddingTop: 14, paddingBottom: 14 },
});
