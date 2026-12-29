// src/ui/notice.tsx
// A quiet box on a card screen that says what the person should know, with at most one button.
import { StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { AppButton } from './app-button';
import { radius, SIDE, space } from './theme';

type Props = { text: string; action?: { label: string; onPress: () => void } };

export function Notice({ text, action }: Props) {
  const { colors } = useTheme();

  return (
    <View style={[styles.box, { backgroundColor: colors.secondaryContainer }]}>
      <Text variant="bodyLarge" accessibilityLiveRegion="polite" style={{ color: colors.onSecondaryContainer }}>
        {text}
      </Text>
      {action && <AppButton label={action.label} onPress={action.onPress} style={styles.button} />}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginHorizontal: SIDE, paddingHorizontal: space.l, paddingVertical: space.m, borderRadius: radius.extraLarge },
  button: { alignSelf: 'flex-start', marginLeft: -space.m, marginBottom: -space.s },
});
