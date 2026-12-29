// src/features/people/search-field.tsx
// Looks like a search field and opens the search, where the keyboard comes up by itself.
import { StyleSheet, View } from 'react-native';
import { Icon, Text, TouchableRipple, useTheme } from 'react-native-paper';

import { openScreen } from '@/ui/tap-guard';
import { radius, SIDE, space, TOUCH } from '@/ui/theme';

export const SEARCH_LABEL = 'Search people by name';

export function SearchField() {
  const { colors } = useTheme();

  return (
    <TouchableRipple borderless accessibilityRole="button" accessibilityLabel={SEARCH_LABEL} onPress={() => openScreen('/search')} style={[styles.field, { backgroundColor: colors.elevation.level3 }]}>
      <View style={styles.inside}>
        <Icon source="magnify" size={24} color={colors.onSurfaceVariant} />
        <Text variant="bodyLarge" style={[styles.text, { color: colors.onSurfaceVariant }]}>{SEARCH_LABEL}</Text>
      </View>
    </TouchableRipple>
  );
}

const styles = StyleSheet.create({
  field: { marginHorizontal: SIDE, minHeight: TOUCH + space.s, borderRadius: radius.extraLarge, justifyContent: 'center', paddingHorizontal: space.l, paddingVertical: space.s },
  inside: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  text: { flex: 1 },
});
