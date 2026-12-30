// src/ui/overlay.tsx
// The layer above all screens in which windows and menus open. The phone's own Back and a tap next to it close it, and the screen reader does not reach the page behind it.
import { type PropsWithChildren, useEffect, useSyncExternalStore } from 'react';
import { BackHandler, Pressable, StyleSheet, View } from 'react-native';
import { Portal } from 'react-native-paper';

import { ignoreTaps } from './tap-guard';

let open = 0;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function countLayer(change: 1 | -1) {
  open += change;
  listeners.forEach((listener) => listener());
}

// Whether a window or menu is open, for something that must not come up over it.
export const useHasLayer = () => useSyncExternalStore(subscribe, () => open > 0);

// Sits around all screens, but not around the windows. While a window is open the screen reader must not reach the page behind it, and Android has no other way to say so.
export function BehindWindows({ children }: PropsWithChildren) {
  const covered = useHasLayer();

  return (
    <View collapsable={false} importantForAccessibility={covered ? 'no-hide-descendants' : 'auto'} style={styles.fill}>
      {children}
    </View>
  );
}

// backdrop: a colour that dims the page. A menu leaves the page as it is.
export function Overlay({ onClose, backdrop, children }: PropsWithChildren<{ onClose: () => void; backdrop?: string }>) {
  // A tap that opened or closed this layer must not count twice.
  useEffect(() => {
    ignoreTaps();
    return ignoreTaps;
  }, []);

  useEffect(() => {
    countLayer(1);
    return () => countLayer(-1);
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
      <View style={StyleSheet.absoluteFill}>
        {/* Every window has a button that closes it, and so does the phone's own Back. The screen reader would read this one before the title. */}
        <Pressable accessible={false} importantForAccessibility="no" onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: backdrop }]} />
        {children}
      </View>
    </Portal>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
