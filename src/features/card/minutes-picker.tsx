// src/features/card/minutes-picker.tsx
// Chooses a length of time in steps of 5 minutes, by a quick choice, or by typing the minutes.
import { StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { ChoiceChips } from '@/ui/choice-chips';
import { Stepper } from '@/ui/stepper';

import { checkMinutes, LIMITS } from './limits';
import { sayMinutes } from './summary';

const STEP = 5;

type Props = { value: number | null; choices: number[]; zeroLabel?: string; onChange: (minutes: number | null) => void };

export function MinutesPicker({ value, choices, zeroLabel, onChange }: Props) {
  const { colors } = useTheme();
  const move = (step: number) => onChange(Math.min(LIMITS.minutes, Math.max(0, (value ?? 0) + step)));

  return (
    <View style={styles.box}>
      <Stepper
        valueLabel={value === null ? 'Time not filled yet' : sayMinutes(value)}
        lessLabel="5 minutes less"
        moreLabel="5 minutes more"
        onLess={() => move(-STEP)}
        onMore={() => move(STEP)}
        question={{
          title: 'How many minutes?',
          value,
          hint: 'Leave it empty if you do not want to fill it in.',
          onSave: (minutes) => {
            const problem = checkMinutes(minutes);
            if (!problem) onChange(minutes);
            return problem;
          },
        }}>
        <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.time, value === null && { color: colors.onSurfaceVariant }]}>
          {value === null ? '– min' : sayMinutes(value)}
        </Text>
      </Stepper>
      <ChoiceChips value={value} onChoose={onChange} choices={choices.map((minutes) => ({ value: minutes, label: minutes === 0 && zeroLabel ? zeroLabel : sayMinutes(minutes) }))} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 16 },
  time: { fontSize: 44, lineHeight: 52, fontWeight: '600' },
});
