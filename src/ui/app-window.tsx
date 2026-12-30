// src/ui/app-window.tsx
// The small window that every question and typing field of the app opens in. Show it only while it is needed.
// It keeps itself above the keyboard: on a small screen its middle scrolls, and its buttons always stay visible.
import { type PropsWithChildren, useEffect, useRef, useState } from 'react';
import { Keyboard, ScrollView, type ScrollViewInstance, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton } from './app-button';
import { Overlay } from './overlay';
import { radius, SIDE, space } from './theme';

type Props = PropsWithChildren<{
  title: string;
  // A line under the title, such as the day it is about.
  about?: string;
  actions: { label: string; onPress: () => void; busy?: boolean; danger?: boolean }[];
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
  const middle = useRef<ScrollViewInstance>(null);
  const contentHeight = useRef<number | null>(null);

  // The middle only grows when a message appears at its end. With large text on a small phone that end is out of sight, so it scrolls there.
  function showNewMessage(_: number, now: number) {
    if (contentHeight.current !== null && now > contentHeight.current) middle.current?.scrollToEnd();
    contentHeight.current = now;
  }

  return (
    <Overlay onClose={onClose} backdrop={colors.backdrop}>
      <View pointerEvents="box-none" onLayout={(event) => setHeight(event.nativeEvent.layout.height)} style={StyleSheet.absoluteFill}>
        <View pointerEvents="box-none" style={[styles.space, typing && styles.high, { paddingTop: top + (typing ? height * 0.05 : space.m), paddingBottom: Math.max(bottom, covered) + space.s }]}>
          <View style={[styles.window, { backgroundColor: colors.elevation.level3 }]}>
            <ScrollView ref={middle} onContentSizeChange={showNewMessage} keyboardShouldPersistTaps="handled" style={styles.scroll} contentContainerStyle={styles.content}>
              <View>
                <Text variant="headlineSmall" accessibilityRole="header">
                  {title}
                </Text>
                {about && <Text variant="bodyLarge" style={{ color: colors.onSurfaceVariant }}>{about}</Text>}
              </View>
              {children}
            </ScrollView>
            <View style={styles.actions}>
              {actions.map((action, index) => (
                <AppButton key={index} {...action} />
              ))}
            </View>
          </View>
        </View>
      </View>
    </Overlay>
  );
}

const styles = StyleSheet.create({
  space: { ...StyleSheet.absoluteFill, justifyContent: 'center', alignItems: 'center', paddingHorizontal: SIDE },
  high: { justifyContent: 'flex-start' },
  window: { width: '100%', maxWidth: 480, maxHeight: '100%', borderRadius: radius.extraLarge, overflow: 'hidden' },
  scroll: { flexGrow: 0, flexShrink: 1 },
  content: { paddingHorizontal: space.xl, paddingTop: space.xl, gap: space.l },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: space.s, padding: space.m },
});
