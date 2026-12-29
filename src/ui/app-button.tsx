// src/ui/app-button.tsx
// The app's button with words. It grows with the text size of the phone and is never lower than 48, which Paper's own button does not do.
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { Icon, Text, TouchableRipple, useTheme } from 'react-native-paper';

import { radius, space, TOUCH } from './theme';

type Props = {
  label: string;
  // Read aloud instead of the label, when the same words are on several buttons.
  spokenLabel?: string;
  onPress: () => void;
  icon?: string;
  // filled is the one main action of a screen, quiet is for an action that should not draw attention.
  look?: 'filled' | 'text' | 'quiet';
  style?: StyleProp<ViewStyle>;
};

export function AppButton({ label, spokenLabel = label, onPress, icon, look = 'text', style }: Props) {
  const { colors } = useTheme();
  const colour = { filled: colors.onPrimary, text: colors.primary, quiet: colors.onSurfaceVariant }[look];

  return (
    <TouchableRipple borderless accessibilityRole="button" accessibilityLabel={spokenLabel} onPress={onPress} style={[styles.button, look === 'filled' && [styles.filled, { backgroundColor: colors.primary }], style]}>
      <View style={styles.inside}>
        {icon && <Icon source={icon} size={20} color={colour} />}
        <Text variant="titleMedium" style={[styles.label, { color: colour }]}>{label}</Text>
      </View>
    </TouchableRipple>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: TOUCH, minWidth: TOUCH, borderRadius: radius.full, justifyContent: 'center', paddingHorizontal: space.m, paddingVertical: space.s },
  filled: { paddingHorizontal: space.xl },
  inside: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.s },
  label: { flexShrink: 1, textAlign: 'center' },
});
