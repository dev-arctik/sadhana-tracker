// src/ui/screen.tsx
// Common frame for every tab: a large title at the top and content that scrolls below it.
import type { PropsWithChildren } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function Screen({ title, children }: PropsWithChildren<{ title: string }>) {
  const { colors } = useTheme();
  const { top } = useSafeAreaInsets();

  return (
    <View style={[styles.fill, { backgroundColor: colors.background, paddingTop: top }]}>
      <Text variant="headlineMedium" accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <ScrollView contentContainerStyle={styles.content}>{children}</ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  title: { fontWeight: '600', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12 },
  content: { flexGrow: 1, paddingHorizontal: 20, paddingBottom: 24, gap: 16 },
});
