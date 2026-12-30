// src/ui/offer-box.tsx
// The box on Today that offers something once: a question, one line below it, "Not now", and the button that leads on.
import { StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { AppButton } from './app-button';
import { radius, SIDE, space } from './theme';

type Props = { title: string; text: string; label: string; onPress: () => void; onClose: () => void };

export function OfferBox({ title, text, label, onPress, onClose }: Props) {
  const { colors } = useTheme();

  return (
    <View style={[styles.box, { backgroundColor: colors.elevation.level2 }]}>
      <Text variant="titleMedium" accessibilityRole="header">{title}</Text>
      <Text variant="bodyLarge" style={{ color: colors.onSurfaceVariant }}>{text}</Text>
      <View style={styles.buttons}>
        <AppButton label="Not now" look="quiet" onPress={onClose} />
        <AppButton label={label} onPress={onPress} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginHorizontal: SIDE, padding: space.l, paddingBottom: space.s, borderRadius: radius.extraLarge, gap: space.xs },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: space.s, marginRight: -space.m },
});
