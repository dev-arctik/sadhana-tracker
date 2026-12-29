// src/ui/app-window.tsx
// The small window that every question and typing field of the app opens in. Show it only while it is needed.
// It keeps itself above the keyboard: on a small screen its middle scrolls, and its buttons always stay visible.
import { type PropsWithChildren, useEffect, useState } from 'react';
import { BackHandler, Keyboard, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Portal, Text, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton } from './app-button';
import { ignoreTaps } from './tap-guard';

type Props = PropsWithChildren<{
  title: string;
  // A line under the title, such as the day it is about.
  about?: string;
  actions: { label: string; onPress: () => void }[];
  onClose: () => void;
  // A window with a typing field stays near the top, so it does not jump when the keyboard comes up.
  typing?: boolean;
}>;

function useKeyboardTop(): number | null {
  const [top, setTop] = useState(() => Keyboard.metrics()?.screenY ?? null);

  useEffect(() => {
    const listeners = [Keyboard.addListener('keyboardDidShow', (event) => setTop(event.endCoordinates.screenY)), Keyboard.addListener('keyboardDidHide', () => setTop(null))];
    return () => listeners.forEach((listener) => listener.remove());
  }, []);

  return top;
}

export function AppWindow({ title, about, actions, onClose, typing, children }: Props) {
  const { colors } = useTheme();
  const { top, bottom } = useSafeAreaInsets();
  const [height, setHeight] = useState(useWindowDimensions().height);
  const keyboardTop = useKeyboardTop();
  const covered = keyboardTop === null ? 0 : Math.max(0, height - keyboardTop);

  // A tap that opened or closed this window must not count twice.
  useEffect(() => {
    ignoreTaps();
    return ignoreTaps;
  }, []);

  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => listener.remove();
  }, [onClose]);

  return (
    <Portal>
      <View accessibilityViewIsModal onLayout={(event) => setHeight(event.nativeEvent.layout.height)} style={StyleSheet.absoluteFill}>
        <Pressable accessibilityLabel="Close" accessibilityRole="button" onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: colors.backdrop }]} />
        <View pointerEvents="box-none" style={[styles.space, typing && styles.high, { paddingTop: top + (typing ? height * 0.05 : 12), paddingBottom: Math.max(bottom, covered) + 8 }]}>
          <View style={[styles.window, { backgroundColor: colors.elevation.level3 }]}>
            <ScrollView keyboardShouldPersistTaps="handled" style={styles.scroll} contentContainerStyle={styles.content}>
              <View>
                <Text accessibilityRole="header" style={styles.title}>
                  {title}
                </Text>
                {about && <Text style={[styles.about, { color: colors.onSurfaceVariant }]}>{about}</Text>}
              </View>
              {children}
            </ScrollView>
            <View style={styles.actions}>
              {actions.map(({ label, onPress }) => (
                <AppButton key={label} label={label} onPress={onPress} />
              ))}
            </View>
          </View>
        </View>
      </View>
    </Portal>
  );
}

const styles = StyleSheet.create({
  space: { ...StyleSheet.absoluteFill, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24 },
  high: { justifyContent: 'flex-start' },
  window: { width: '100%', maxWidth: 480, maxHeight: '100%', borderRadius: 28, overflow: 'hidden' },
  scroll: { flexGrow: 0, flexShrink: 1 },
  content: { paddingHorizontal: 24, paddingTop: 20, gap: 12 },
  title: { fontSize: 24, lineHeight: 30, fontWeight: '500' },
  about: { fontSize: 16, lineHeight: 22 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8, paddingHorizontal: 12, paddingVertical: 10 },
});
