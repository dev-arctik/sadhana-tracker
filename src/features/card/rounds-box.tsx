// src/features/card/rounds-box.tsx
// The grey box with the title "Mala rounds" that holds the counter on the Today and past day screens.
import type { PropsWithChildren, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { radius, SIDE, space } from '@/ui/theme';

export function RoundsBox({ action, children }: PropsWithChildren<{ action?: ReactNode }>) {
  const { colors } = useTheme();

  return (
    <View style={[styles.box, { backgroundColor: colors.elevation.level2 }]}>
      <View style={styles.top}>
        <Text variant="titleMedium" accessibilityRole="header">
          Mala rounds
        </Text>
        {action}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginHorizontal: SIDE, padding: space.l, borderRadius: radius.extraLarge, gap: space.l },
  top: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.m, alignItems: 'center', justifyContent: 'space-between' },
});
