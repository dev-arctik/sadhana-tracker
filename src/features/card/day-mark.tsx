// src/features/card/day-mark.tsx
// The small box around a day or a number of rounds that shows how the day went.
// Each state has its own shape and not only its own colour: nothing, a dashed line, a full line, a filled box, and a filled box with a plus.
import { StyleSheet, View } from 'react-native';
import { Icon, Text } from 'react-native-paper';

import { useAppTheme } from '@/ui/theme';

import type { DayState } from './summary';

type Props = {
  state: DayState;
  size: number;
  // Left out in a legend, where the box stands alone.
  label?: string;
  faint?: boolean;
};

export function DayMark({ state, size, label, faint }: Props) {
  const { colors } = useAppTheme();
  const look = {
    empty: { box: undefined, text: colors.onSurfaceVariant },
    zero: { box: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.outline }, text: colors.onSurface },
    below: { box: { borderWidth: 1.5, borderColor: colors.outline }, text: colors.onSurface },
    met: { box: { backgroundColor: colors.primary }, text: colors.onPrimary },
    extra: { box: { backgroundColor: colors.goalMet }, text: colors.onGoalMet },
  }[state] as { box?: object; text: string };

  return (
    <View style={[styles.box, { width: size, height: size, borderRadius: size * 0.3 }, look.box]}>
      {label !== undefined && (
        <Text maxFontSizeMultiplier={1.8} style={[styles.label, { color: faint ? colors.onSurfaceDisabled : look.text }]}>
          {label}
        </Text>
      )}
      {state === 'extra' && (
        <View style={label !== undefined && styles.corner}>
          <Icon source="plus" size={label === undefined ? 14 : 12} color={look.text} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 13, fontWeight: '600', textAlign: 'center' },
  corner: { position: 'absolute', top: 1, right: 2 },
});
