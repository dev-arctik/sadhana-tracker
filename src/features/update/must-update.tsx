// src/features/update/must-update.tsx
// The page for a version that the server no longer understands. The own card still works, everything that needs the server shows this page.
import type { ComponentType } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { updates } from '@/features/card/stores';
import { ProblemText } from '@/features/people/problem-text';
import { AppButton } from '@/ui/app-button';
import { openTab, useIgnoreTapsOnArrival } from '@/ui/tap-guard';
import { SIDE, space } from '@/ui/theme';
import { WatchedScroll } from '@/ui/watched-scroll';

import { useDownload, useUpdates } from './use-updates';

export function MustUpdate() {
  const { colors } = useTheme();
  const { top, bottom } = useSafeAreaInsets();
  const { problem, download } = useDownload();
  useIgnoreTapsOnArrival();

  function openCard() {
    updates.putOff();
    openTab('/');
  }

  return (
    <View style={[styles.fill, { backgroundColor: colors.background, paddingTop: top }]}>
      <WatchedScroll contentContainerStyle={styles.content}>
        <Text variant="headlineMedium" accessibilityRole="header">Please update to continue</Text>
        <Text variant="bodyLarge">This version can no longer send or fetch cards. Your cards on this phone are safe.</Text>
        <Text variant="bodyLarge">Your browser downloads the file. Open it there and touch Install. Android will ask you to confirm.</Text>
      </WatchedScroll>
      <View style={[styles.footer, { paddingBottom: bottom + space.l }]}>
        <ProblemText text={problem} />
        <AppButton look="filled" label="Get update" onPress={() => void download()} />
        <AppButton label="Fill in my card first" onPress={openCard} />
      </View>
    </View>
  );
}

// For every screen that is about other people or changes something on the server.
export function needsServer(Content: ComponentType) {
  return function ServerScreen() {
    return useUpdates().verdict === 'must' ? <MustUpdate /> : <Content />;
  };
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: SIDE, paddingVertical: space.xl, gap: space.l },
  footer: { paddingHorizontal: SIDE, paddingTop: space.m, gap: space.s },
});
