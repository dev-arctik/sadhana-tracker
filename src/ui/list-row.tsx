// src/ui/list-row.tsx
// One row that opens another screen: an optional icon, a title, an optional line below it, and an arrow or the word "Add" at the end. danger makes the title red, for something that takes a thing away.
import { StyleSheet, View } from 'react-native';
import { Icon, Text, TouchableRipple, useTheme } from 'react-native-paper';

import { SIDE, space, TOUCH } from './theme';

type Props = { icon?: string; title: string; text?: string; add?: boolean; danger?: boolean; onPress?: () => void };

export function ListRow({ icon, title, text, add, danger, onPress }: Props) {
  const { colors } = useTheme();

  return (
    <TouchableRipple accessibilityRole={onPress && 'button'} accessibilityLabel={text ? `${title}. ${text}` : title} disabled={!onPress} onPress={onPress}>
      <View style={styles.row}>
        {icon && <Icon source={icon} size={24} color={colors.primary} />}
        <View style={styles.words}>
          <Text variant="bodyLarge" style={[styles.title, danger && { color: colors.error }]}>{title}</Text>
          {text && (
            <Text variant="bodyMedium" numberOfLines={3} style={{ color: colors.onSurfaceVariant }}>
              {text}
            </Text>
          )}
        </View>
        {add && <Text variant="titleMedium" style={{ color: colors.primary }}>Add</Text>}
        {!add && onPress && <Icon source="chevron-right" size={24} color={colors.onSurfaceVariant} />}
      </View>
    </TouchableRipple>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: TOUCH, paddingHorizontal: SIDE, paddingVertical: space.s, flexDirection: 'row', alignItems: 'center', gap: space.l },
  words: { flex: 1 },
  title: { fontWeight: '500' },
});
