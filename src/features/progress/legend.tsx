// src/features/progress/legend.tsx
// What the marks of the days mean, below the month and above the list of devotees.
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { DayMark } from '@/features/card/day-mark';
import type { DayState } from '@/features/card/summary';
import { space } from '@/ui/theme';

// A meaning without a state has no mark, because the place stays blank.
export type Meaning = { state?: DayState; text: string };

export const MET: Meaning = { state: 'met', text: 'Goal met' };
export const BELOW: Meaning = { state: 'below', text: 'Below goal' };

// Each day says in words how it went, so the screen reader does not need the legend.
export function Legend({ meanings }: { meanings: Meaning[] }) {
  return (
    <View importantForAccessibility="no-hide-descendants" style={styles.legend}>
      {meanings.map(({ state, text }) => (
        <View key={text} style={styles.meaning}>
          {state && <DayMark state={state} size={18} />}
          <Text variant="bodyMedium">{text}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.l, rowGap: space.s },
  meaning: { flexDirection: 'row', alignItems: 'center', gap: space.s },
});
