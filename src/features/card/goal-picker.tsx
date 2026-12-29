// src/features/card/goal-picker.tsx
// Chooses the daily number of rounds: a large number with minus and plus, and the common goals below. Used in Settings and at the start.
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { ChoiceChips } from '@/ui/choice-chips';
import { Stepper } from '@/ui/stepper';
import { radius, space, useAppTheme } from '@/ui/theme';

import { checkGoal, LIMITS } from './limits';

const COMMON = [1, 4, 8, 16].map((value) => ({ value, label: String(value) }));

export function GoalPicker({ goal, onChange }: { goal: number; onChange: (goal: number) => void }) {
  const { colors, fonts } = useAppTheme();
  const unit = goal === 1 ? 'round a day' : 'rounds a day';

  return (
    <>
      <View style={[styles.box, { backgroundColor: colors.elevation.level2 }]}>
        <Stepper
          size={64}
          valueLabel={`${goal} ${unit}`}
          lessLabel="One less"
          moreLabel="One more"
          onLess={() => onChange(Math.max(1, goal - 1))}
          onMore={() => onChange(Math.min(LIMITS.goal, goal + 1))}
          question={{
            title: 'Rounds a day',
            value: goal,
            action: 'Set',
            onSave: (value) => {
              const message = checkGoal(value ?? 0);
              if (!message && value) onChange(value);
              return message;
            },
          }}>
          <Text style={fonts.hero}>{goal}</Text>
          <Text variant="bodyLarge" style={{ color: colors.onSurfaceVariant, textAlign: 'center' }}>{unit}</Text>
        </Stepper>
      </View>
      <View style={styles.common}>
        <Text variant="titleMedium" accessibilityRole="header">
          Common goals
        </Text>
        <ChoiceChips choices={COMMON} value={goal} onChoose={onChange} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: radius.extraLarge, padding: space.xl },
  common: { gap: space.m },
});
