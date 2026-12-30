// src/features/card/day-mark.tsx
// The small box around a day or a number of rounds that shows how the day went.
// Each state has its own shape and not only its own colour: nothing, a dashed line, a full line, and a filled box.
// Gold means that the goal was met, here and everywhere else in the app.
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { radius, useAppTheme } from '@/ui/theme';

import type { DayState } from './summary';

type Props = {
  state: DayState;
  size: number;
  // As wide as there is room for, and size is the height only. For the narrow boxes in the list of devotees.
  wide?: boolean;
  // Left out in a legend, where the box stands alone.
  label?: string;
  faint?: boolean;
};

export function DayMark({ state, size, wide, label, faint }: Props) {
  const { colors } = useAppTheme();
  const look = {
    empty: { box: undefined, text: colors.onSurfaceVariant },
    zero: { box: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.outline }, text: colors.onSurface },
    below: { box: { borderWidth: 1.5, borderColor: colors.outline }, text: colors.onSurface },
    // The darker edge is for the light theme, where gold alone is hard to tell from the background.
    met: { box: { borderWidth: 1.5, borderColor: colors.tertiary, backgroundColor: colors.goalMet }, text: colors.onGoalMet },
  }[state] as { box?: object; text: string };

  // collapsable: an empty box would get no view of its own on Android. The one made later, when the goal is met, gets only the styles that changed, so its corners would be square.
  return (
    <View collapsable={false} style={[styles.box, { height: size, borderRadius: label === undefined ? radius.extraSmall : radius.small }, wide ? styles.wide : { width: size }, look.box]}>
      {label !== undefined && (
        <Text variant={wide ? 'labelMedium' : 'titleSmall'} numberOfLines={1} maxFontSizeMultiplier={wide ? 1.4 : 1.8} style={[styles.label, { color: faint ? colors.onSurfaceDisabled : look.text }]}>
          {label}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
  wide: { flex: 1 },
  label: { textAlign: 'center' },
});
