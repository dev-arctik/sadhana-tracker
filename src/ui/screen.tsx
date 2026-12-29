// src/ui/screen.tsx
// Common frame for every tab: a large title at the top and content that scrolls below it.
import type { PropsWithChildren, ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useIgnoreTapsOnArrival } from './tap-guard';
import { SIDE, space } from './theme';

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
          <Text variant="headlineMedium" accessibilityRole="header">
            {title}
          </Text>
          {subtitle && <Text variant="bodyLarge" style={{ color: colors.onSurfaceVariant }}>{subtitle}</Text>}
        </View>
        {actions}
      </View>
      <ScrollView contentContainerStyle={[styles.content, !fullWidth && styles.sides]}>{children}</ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  // The icons on the right are smaller than their buttons. With this space the last icon itself ends at the side margin.
  header: { flexDirection: 'row', alignItems: 'center', paddingLeft: SIDE, paddingRight: space.xs, paddingTop: space.l, paddingBottom: space.m },
  content: { flexGrow: 1, paddingBottom: space.xl, gap: space.l },
  sides: { paddingHorizontal: SIDE },
});
