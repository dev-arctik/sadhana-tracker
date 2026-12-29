// src/ui/page.tsx
// Common frame for every screen that opens on top of the tabs: a back arrow, a title, scrolling content and an optional fixed part at the bottom.
import { router } from 'expo-router';
import type { PropsWithChildren, ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { IconButton, Text, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useIgnoreTapsOnArrival } from './tap-guard';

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
        <IconButton icon="arrow-left" size={24} iconColor={colors.onSurface} accessibilityLabel="Back" onPress={goBack} style={styles.back} />
        <View style={styles.fill}>
          <Text accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
          {subtitle && <Text style={[styles.subtitle, { color: colors.onSurfaceVariant }]}>{subtitle}</Text>}
        </View>
        {action}
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, !fullWidth && styles.sides, !footer && { paddingBottom: bottom + 24 }]}>
        {children}
      </ScrollView>
      {footer && <View style={[styles.footer, { paddingBottom: bottom + 16 }]}>{footer}</View>}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: 8, paddingRight: 12, paddingTop: 12, paddingBottom: 8 },
  back: { width: 48, height: 48, margin: 0 },
  title: { fontSize: 24, lineHeight: 30, fontWeight: '600' },
  subtitle: { fontSize: 14, lineHeight: 19 },
  content: { flexGrow: 1, paddingTop: 8, paddingBottom: 24 },
  sides: { paddingHorizontal: 24, gap: 28 },
  footer: { paddingHorizontal: 24, paddingTop: 12, gap: 8 },
});
