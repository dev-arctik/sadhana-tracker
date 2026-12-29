// src/ui/screen.tsx
// Common frame for every tab: a large title at the top and content that scrolls below it.
import type { PropsWithChildren, ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useIgnoreTapsOnArrival } from './tap-guard';

type Props = PropsWithChildren<{
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  // For content that brings its own side space, such as rows that react to a touch over the full width.
  fullWidth?: boolean;
}>;

export function Screen({ title, subtitle, actions, fullWidth, children }: Props) {
  const { colors } = useTheme();
  const { top } = useSafeAreaInsets();
  useIgnoreTapsOnArrival();

  return (
    <View style={[styles.fill, { backgroundColor: colors.background, paddingTop: top }]}>
      <View style={styles.header}>
        <View style={styles.fill}>
          <Text accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
          {subtitle && <Text style={[styles.subtitle, { color: colors.onSurfaceVariant }]}>{subtitle}</Text>}
        </View>
        {actions}
      </View>
      <ScrollView contentContainerStyle={[styles.content, !fullWidth && styles.sides]}>{children}</ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingLeft: 24, paddingRight: 12, paddingTop: 16, paddingBottom: 12 },
  title: { fontSize: 30, lineHeight: 36, fontWeight: '600' },
  subtitle: { fontSize: 16, lineHeight: 22 },
  content: { flexGrow: 1, paddingBottom: 24, gap: 16 },
  sides: { paddingHorizontal: 24 },
});
