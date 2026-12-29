// src/ui/tap-guard.tsx
// Ignores touches for a moment after a screen or window appears or closes.
// Without it, the second tap of a double tap lands on whatever has just come up under the finger.
import { type Href, router, useFocusEffect } from 'expo-router';
import { type PropsWithChildren, useSyncExternalStore } from 'react';
import { StyleSheet, View } from 'react-native';

// Longer than the pause inside a double tap, shorter than anyone needs to read a new screen.
export const DOUBLE_TAP = 400;

let quiet: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();

const isQuiet = () => quiet !== null;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function setQuiet(next: typeof quiet) {
  if (quiet !== null) clearTimeout(quiet);
  quiet = next;
  listeners.forEach((listener) => listener());
}

export const ignoreTaps = () => setQuiet(setTimeout(() => setQuiet(null), DOUBLE_TAP));

export const useIgnoreTapsOnArrival = () => useFocusEffect(ignoreTaps);

// Opens a screen from a touch. It starts ignoring at once, because the second tap can come before the new screen says it has arrived.
export function openScreen(href: Href) {
  ignoreTaps();
  router.navigate(href);
}

// Closes every page above the tabs and shows this tab, for example after a request was sent.
export function openTab(href: Href) {
  ignoreTaps();
  if (router.canDismiss()) router.dismissAll();
  router.navigate(href);
}

// Sits around the whole app. pointerEvents is what stops Android's own typing fields: they take a touch before JavaScript hears of it.
// The other check covers the few milliseconds until Android has been told.
export function TapGuard({ children }: PropsWithChildren) {
  const ignoring = useSyncExternalStore(subscribe, isQuiet);

  return (
    <View collapsable={false} pointerEvents={ignoring ? 'none' : 'auto'} style={styles.fill} onStartShouldSetResponderCapture={isQuiet}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
