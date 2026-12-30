// src/ui/page.tsx
// Common frame for every screen that opens on top of the tabs: a back arrow, a title, scrolling content and an optional fixed part at the bottom.
import { router } from 'expo-router';
import type { PropsWithChildren, ReactNode } from 'react';
import { KeyboardAvoidingView, StyleSheet, View } from 'react-native';
import { IconButton, Text, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useIgnoreTapsOnArrival } from './tap-guard';
import { iconButton, radius, SIDE, space } from './theme';
import { WatchedScroll } from './watched-scroll';

// A screen opened from a link has nothing behind it, so it goes to the Today tab instead.
export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

type Props = PropsWithChildren<{
  // Left out where the content begins with a name of its own, such as the page of a person.
  title?: string;
  // In the place of the title, such as a search field.
  header?: ReactNode;
  subtitle?: string;
  action?: ReactNode;
  footer?: ReactNode;
  fullWidth?: boolean;
  onBack?: () => void;
  // For one of several steps. A bar next to the arrow shows how far it is, and the title gets a line of its own.
  step?: { now: number; of: number };
}>;

export function Page({ title, header, subtitle, action, footer, fullWidth, onBack = goBack, step, children }: Props) {
  const { colors } = useTheme();
  const { top, bottom } = useSafeAreaInsets();
  useIgnoreTapsOnArrival();

  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.fill, { backgroundColor: colors.background, paddingTop: top }]}>
      <View style={styles.header}>
        <IconButton icon="arrow-left" size={24} iconColor={colors.onSurface} accessibilityLabel="Back" onPress={onBack} style={iconButton} />
        {step ? (
          <View accessible accessibilityLabel={`Step ${step.now} of ${step.of}`} style={styles.progress}>
            <View style={[styles.bar, { backgroundColor: colors.surfaceVariant }]}>
              <View style={[styles.bar, { flex: step.now, backgroundColor: colors.primary }]} />
              <View style={{ flex: step.of - step.now }} />
            </View>
            <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>{`${step.now} of ${step.of}`}</Text>
          </View>
        ) : (
          <View style={styles.fill}>
            {header}
            {/* It does not scroll. With large letters a long name would take half of a small screen. */}
            {title && (
              <Text variant="headlineSmall" accessibilityRole="header" numberOfLines={3}>
                {title}
              </Text>
            )}
            {subtitle && <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>{subtitle}</Text>}
          </View>
        )}
        {action}
      </View>
      {step && (
        <Text variant="headlineMedium" accessibilityRole="header" style={styles.stepTitle}>
          {title}
        </Text>
      )}
      <WatchedScroll contentContainerStyle={[styles.content, !fullWidth && styles.sides, !footer && { paddingBottom: bottom + space.xl }]}>
        {children}
      </WatchedScroll>
      {footer && <View style={[styles.footer, { paddingBottom: bottom + space.l }]}>{footer}</View>}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  // The icons are smaller than their buttons. With this space the arrow itself starts at the side margin.
  header: { flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingHorizontal: space.xs, paddingTop: space.m, paddingBottom: space.s },
  progress: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingLeft: space.s, paddingRight: space.m },
  bar: { flex: 1, height: 8, borderRadius: radius.extraSmall, flexDirection: 'row' },
  stepTitle: { paddingHorizontal: SIDE, paddingBottom: space.s },
  content: { flexGrow: 1, paddingTop: space.s, paddingBottom: space.xl },
  sides: { paddingHorizontal: SIDE, gap: space.group },
  footer: { paddingHorizontal: SIDE, paddingTop: space.m, gap: space.s },
});
