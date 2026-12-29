// src/ui/empty-state.tsx
// Fills a page that has nothing to show: what goes here, or why it is not there, and one button that leads on.
import { StyleSheet, View } from 'react-native';
import { Icon, Text, useTheme } from 'react-native-paper';

import { AppButton } from './app-button';
import { radius, SIDE, space } from './theme';

type Props = { icon: string; title?: string; text: string; action?: { label: string; onPress: () => void; busy?: boolean } };

export function EmptyState({ icon, title, text, action }: Props) {
  const { colors } = useTheme();

  return (
    <View style={styles.box}>
      <View style={[styles.circle, { backgroundColor: colors.secondaryContainer }]}>
        <Icon source={icon} size={36} color={colors.onSecondaryContainer} />
      </View>
      {title && (
        <Text variant="titleLarge" accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
      )}
      <Text variant="bodyLarge" accessibilityLiveRegion="polite" style={[styles.text, { color: colors.onSurfaceVariant }]}>
        {text}
      </Text>
      {action && <AppButton look="filled" {...action} style={styles.button} />}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: space.s, paddingHorizontal: SIDE, paddingVertical: space.xl },
  circle: { width: 80, height: 80, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', marginBottom: space.s },
  title: { textAlign: 'center' },
  text: { textAlign: 'center', maxWidth: 300 },
  button: { marginTop: space.l },
});
