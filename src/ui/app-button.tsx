// src/ui/app-button.tsx
// The app's button with words. It grows with the text size of the phone and is never lower than 48, which Paper's own button does not do.
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { ActivityIndicator, Icon, Text, TouchableRipple, useTheme } from 'react-native-paper';

import { radius, space, TOUCH } from './theme';

type Props = {
  label: string;
  // Read aloud instead of the label, when the same words are on several buttons.
  spokenLabel?: string;
  onPress: () => void;
  icon?: string;
  // filled is the one main action of a screen, outlined a second one beside it, and quiet is for an action that should not draw attention.
  look?: 'filled' | 'outlined' | 'text' | 'quiet';
  // Red, for something that takes a thing away.
  danger?: boolean;
  // Something is going on. The button shows a turning ring and does nothing until it is done.
  busy?: boolean;
  // It cannot be touched until something else on the page was done.
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function AppButton({ label, spokenLabel = label, onPress, icon, look = 'text', danger = false, busy = false, disabled = false, style }: Props) {
  const { colors } = useTheme();
  const colour = danger ? colors.error : { filled: colors.onPrimary, outlined: colors.primary, text: colors.primary, quiet: colors.onSurfaceVariant }[look];

  return (
    <TouchableRipple borderless accessibilityRole="button" accessibilityLabel={spokenLabel} accessibilityState={{ busy, disabled: busy || disabled }} disabled={busy || disabled} onPress={onPress} style={[styles.button, look === 'filled' && [styles.wide, { backgroundColor: colors.primary }], look === 'outlined' && [styles.wide, styles.outlined, { borderColor: danger ? colors.error : colors.outline }], disabled && styles.disabled, style]}>
      <View style={styles.inside}>
        {busy && <ActivityIndicator size={20} color={colour} />}
        {icon && !busy && <Icon source={icon} size={20} color={colour} />}
        <Text variant="titleMedium" style={[styles.label, { color: colour }]}>{label}</Text>
      </View>
    </TouchableRipple>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: TOUCH, minWidth: TOUCH, borderRadius: radius.full, justifyContent: 'center', paddingHorizontal: space.m, paddingVertical: space.s },
  wide: { paddingHorizontal: space.xl },
  outlined: { borderWidth: 1 },
  disabled: { opacity: 0.38 },
  inside: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.s },
  label: { flexShrink: 1, textAlign: 'center' },
});
