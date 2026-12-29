// src/ui/page.tsx
// Common frame for every screen that opens on top of the tabs: a back arrow, a title, scrolling content and an optional fixed part at the bottom.
import { router } from 'expo-router';
import type { PropsWithChildren, ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { IconButton, Text, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useIgnoreTapsOnArrival } from './tap-guard';
import { iconButton, SIDE, space } from './theme';

// A screen opened from a link has nothing behind it, so it goes to the Today tab instead.
export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

type Props = PropsWithChildren<{ title: string; subtitle?: string; action?: ReactNode; footer?: ReactNode; fullWidth?: boolean }>;

export function Page({ title, subtitle, action, footer, fullWidth, children }: Props) {
  const { colors } = useTheme();
  const { top, bottom } = useSafeAreaInsets();
  useIgnoreTapsOnArrival();

  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.fill, { backgroundColor: colors.background, paddingTop: top }]}>
      <View style={styles.header}>
        <IconButton icon="arrow-left" size={24} iconColor={colors.onSurface} accessibilityLabel="Back" onPress={goBack} style={iconButton} />
        <View style={styles.fill}>
          <Text variant="headlineSmall" accessibilityRole="header">
            {title}
          </Text>
          {subtitle && <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>{subtitle}</Text>}
        </View>
        {action}
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, !fullWidth && styles.sides, !footer && { paddingBottom: bottom + space.xl }]}>
        {children}
      </ScrollView>
      {footer && <View style={[styles.footer, { paddingBottom: bottom + space.l }]}>{footer}</View>}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  // The icons are smaller than their buttons. With this space the arrow itself starts at the side margin.
  header: { flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingHorizontal: space.xs, paddingTop: space.m, paddingBottom: space.s },
  content: { flexGrow: 1, paddingTop: space.s, paddingBottom: space.xl },
  sides: { paddingHorizontal: SIDE, gap: space.group },
  footer: { paddingHorizontal: SIDE, paddingTop: space.m, gap: space.s },
});
