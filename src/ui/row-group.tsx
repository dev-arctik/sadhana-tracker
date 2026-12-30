// src/ui/row-group.tsx
// Rows that belong together, with a title above them and a line that parts them from the group before.
import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import { Divider, Text } from 'react-native-paper';

import { SIDE, space } from './theme';

export function RowGroup({ title, first, children }: PropsWithChildren<{ title?: string; first?: boolean }>) {
  return (
    <View style={styles.group}>
      {!first && <Divider style={styles.side} />}
      <View>
        {title && <Text variant="titleMedium" accessibilityRole="header" style={styles.title}>{title}</Text>}
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.l },
  side: { marginHorizontal: SIDE },
  title: { paddingHorizontal: SIDE },
});
