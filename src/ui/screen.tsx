// src/ui/screen.tsx
// Common frame for every tab: a large title at the top and content that scrolls below it.
import type { PropsWithChildren, ReactNode } from 'react';
import { KeyboardAvoidingView, StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useIgnoreTapsOnArrival } from './tap-guard';
import { SIDE, space } from './theme';
import { WatchedScroll } from './watched-scroll';

type Props = PropsWithChildren<{
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  // For content that brings its own side space, such as rows that react to a touch over the full width.
  fullWidth?: boolean;
  // A part that stays at the top while the rest scrolls, with what stands above it.
  sticky?: { above: ReactNode; part: ReactNode };
}>;

export function Screen({ title, subtitle, actions, fullWidth, sticky, children }: Props) {
  const { colors } = useTheme();
  const { top } = useSafeAreaInsets();
  useIgnoreTapsOnArrival();

  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.fill, { backgroundColor: colors.background, paddingTop: top }]}>
      <View style={styles.header}>
        <View style={styles.fill}>
          <Text variant="headlineMedium" accessibilityRole="header">
            {title}
          </Text>
          {subtitle && <Text variant="bodyLarge" style={{ color: colors.onSurfaceVariant }}>{subtitle}</Text>}
        </View>
        {actions}
      </View>
      <WatchedScroll contentContainerStyle={[styles.content, !fullWidth && styles.sides]} stickyHeaderIndices={sticky && [1]}>
        {sticky?.above}
        {sticky && <View style={{ backgroundColor: colors.background }}>{sticky.part}</View>}
        {children}
      </WatchedScroll>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  // The icons on the right are smaller than their buttons. With this space the last icon itself ends at the side margin.
  header: { flexDirection: 'row', alignItems: 'center', paddingLeft: SIDE, paddingRight: space.xs, paddingTop: space.l, paddingBottom: space.m },
  content: { flexGrow: 1, paddingBottom: space.xl, gap: space.l },
  sides: { paddingHorizontal: SIDE },
});
