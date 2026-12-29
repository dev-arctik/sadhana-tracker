// src/ui/tap-guard.tsx
// Ignores touches for a moment after a screen or window appears or closes.
// Without it, the second tap of a double tap lands on whatever has just come up under the finger.
import { useFocusEffect } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

// Longer than the pause inside a double tap, shorter than anyone needs to read a new screen.
export const DOUBLE_TAP = 400;

let quietUntil = 0;

// performance.now() is used because it keeps running evenly when the phone's clock is changed.
export function ignoreTaps() {
  quietUntil = performance.now() + DOUBLE_TAP;
}

export const useIgnoreTapsOnArrival = () => useFocusEffect(ignoreTaps);

// Sits around the whole app. A touch it takes for itself never reaches the button below.
export function TapGuard({ children }: PropsWithChildren) {
  return (
    <View style={styles.fill} onStartShouldSetResponderCapture={() => performance.now() < quietUntil}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
