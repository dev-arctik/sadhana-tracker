// src/features/card/rounds-box.tsx
// The grey box with the title "Mala rounds" that holds the counter on the Today and past day screens.
import type { PropsWithChildren, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

export function RoundsBox({ action, children }: PropsWithChildren<{ action?: ReactNode }>) {
  const { colors } = useTheme();

  return (
    <View style={[styles.box, { backgroundColor: colors.elevation.level2 }]}>
      <View style={styles.top}>
        <Text accessibilityRole="header" style={styles.title}>
          Mala rounds
        </Text>
        {action}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginHorizontal: 16, paddingHorizontal: 20, paddingVertical: 18, borderRadius: 24, gap: 14 },
  top: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 18, lineHeight: 24, fontWeight: '600' },
});
