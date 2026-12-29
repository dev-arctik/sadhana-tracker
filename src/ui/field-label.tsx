// src/ui/field-label.tsx
// The question written above a field. When something is wrong with the field it turns red and gets a sign in front, so the colour is not the only mark.
import { StyleSheet, View } from 'react-native';
import { Icon, Text, useTheme } from 'react-native-paper';

export function FieldLabel({ label, wrong, header }: { label: string; wrong?: boolean; header?: boolean }) {
  const { colors } = useTheme();

  return (
    <View style={styles.row}>
      {wrong && <Icon source="alert-circle-outline" size={20} color={colors.error} />}
      <Text accessibilityRole={header ? 'header' : undefined} style={[styles.label, wrong && { color: colors.error }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  label: { flexShrink: 1, fontSize: 16, lineHeight: 22, fontWeight: '600' },
});
