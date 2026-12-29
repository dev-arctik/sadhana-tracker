// src/ui/loading.tsx
// A turning ring while the first answer is on its way, with words for the screen reader.
import { StyleSheet, View } from 'react-native';
import { ActivityIndicator } from 'react-native-paper';

import { space } from './theme';

export function Loading({ label }: { label: string }) {
  return (
    <View accessible accessibilityLiveRegion="polite" accessibilityLabel={label} style={styles.box}>
      <ActivityIndicator size="large" />
    </View>
  );
}

const styles = StyleSheet.create({ box: { alignItems: 'center', paddingVertical: space.xl * 2 } });
