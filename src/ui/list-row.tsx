// src/ui/list-row.tsx
// One row that opens another screen: an optional icon, a title, a line below it, and an arrow or the word "Add" at the end.
import { StyleSheet, View } from 'react-native';
import { Icon, Text, TouchableRipple, useTheme } from 'react-native-paper';

type Props = { icon?: string; title: string; text: string; add?: boolean; onPress?: () => void };

export function ListRow({ icon, title, text, add, onPress }: Props) {
  const { colors } = useTheme();

  return (
    <TouchableRipple accessibilityRole={onPress && 'button'} accessibilityLabel={`${title}. ${text}`} disabled={!onPress} onPress={onPress}>
      <View style={styles.row}>
        {icon && <Icon source={icon} size={24} color={colors.primary} />}
        <View style={styles.words}>
          <Text style={styles.title}>{title}</Text>
          <Text numberOfLines={1} style={[styles.text, { color: colors.onSurfaceVariant }]}>
            {text}
          </Text>
        </View>
        {add && <Text style={[styles.add, { color: colors.primary }]}>Add</Text>}
        {!add && onPress && <Icon source="chevron-right" size={24} color={colors.onSurfaceVariant} />}
      </View>
    </TouchableRipple>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 60, paddingHorizontal: 24, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 16 },
  words: { flex: 1 },
  title: { fontSize: 16, lineHeight: 22, fontWeight: '500' },
  text: { fontSize: 14, lineHeight: 19 },
  add: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
});
