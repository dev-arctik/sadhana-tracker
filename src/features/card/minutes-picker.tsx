// src/features/card/minutes-picker.tsx
// Chooses a length of time in steps of 5 minutes, by a quick choice, or by typing the minutes.
import { StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { ChoiceChips } from '@/ui/choice-chips';
import { FieldLabel } from '@/ui/field-label';
import { Stepper } from '@/ui/stepper';

import { checkMinutes, LIMITS } from './limits';
import { sayMinutes } from './summary';

const STEP = 5;

type Props = {
  value: number | null;
  choices: number[];
  zeroLabel?: string;
  // The question above the number. Left out where the page has asked it already.
  title?: string;
  // What is wrong with the time. The page writes it above Save, and here the screen reader says it.
  problem?: string | null;
  onChange: (minutes: number | null) => void;
};

export function MinutesPicker({ value, choices, zeroLabel, title, problem, onChange }: Props) {
  const { colors } = useTheme();
  const move = (step: number) => onChange(Math.min(LIMITS.minutes, Math.max(0, (value ?? 0) + step)));

  return (
    <View style={styles.box}>
      {title && <FieldLabel header label={title} wrong={Boolean(problem)} />}
      <Stepper
        valueLabel={[value === null ? 'Time not filled yet' : sayMinutes(value), problem].filter(Boolean).join('. ')}
        lessLabel="5 minutes less"
        moreLabel="5 minutes more"
        onLess={() => move(-STEP)}
        onMore={() => move(STEP)}
        question={{
          title: 'How many minutes?',
          value,
          action: 'Set',
          hint: 'Leave it empty if you do not want to fill it in.',
          onSave: (minutes) => {
            const problem = checkMinutes(minutes);
            if (!problem) onChange(minutes);
            return problem;
          },
        }}>
        <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.time, value === null && { color: colors.onSurfaceVariant }, Boolean(problem) && { color: colors.error }]}>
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
