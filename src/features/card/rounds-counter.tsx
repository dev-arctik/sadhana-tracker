// src/features/card/rounds-counter.tsx
// Fills in the rounds of one day with plus and minus, or by typing the number. Every touch is saved at once.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { Stepper } from '@/ui/stepper';
import { useAppTheme } from '@/ui/theme';

import { ProgressBar } from './progress-bar';
import { sayRounds } from './summary';
import type { Card } from './types';
import { saveCard, stepRounds } from './use-card';

export function RoundsCounter({ card }: { card: Card }) {
  const { colors } = useAppTheme();
  const [problem, setProblem] = useState<string | null>(null);
  const { date, rounds, malaGoal } = card;

  function save(value: number | null) {
    const message = saveCard(date, { rounds: value });
    if (!message) setProblem(null);
    return message;
  }

  return (
    <>
      <Stepper
        valueLabel={rounds === null ? `Rounds not filled yet, goal ${malaGoal}` : `${rounds} of ${malaGoal} rounds`}
        lessLabel="One round less"
        moreLabel="One round more"
        onLess={() => setProblem(stepRounds(date, -1))}
        onMore={() => setProblem(stepRounds(date, 1))}
        question={{ title: 'Mala rounds', value: rounds, hint: 'Leave it empty if you do not want to fill it in. Write 0 if you did none.', onSave: save }}>
        <View style={styles.number}>
          <Text style={[styles.done, rounds === null && { color: colors.onSurfaceVariant }]}>{rounds ?? '–'}</Text>
          <Text style={[styles.goal, { color: colors.onSurfaceVariant }]}>of {malaGoal}</Text>
        </View>
      </Stepper>
      <ProgressBar card={card} />
      <Text accessibilityLiveRegion="polite" style={[styles.line, problem !== null && { color: colors.error }]}>
        {problem ?? sayRounds(card, 'full')}
      </Text>
    </>
  );
}

const styles = StyleSheet.create({
  number: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  done: { fontSize: 64, lineHeight: 72, fontWeight: '600' },
  goal: { fontSize: 18, lineHeight: 24 },
  line: { fontSize: 16, lineHeight: 22, fontWeight: '500', textAlign: 'center' },
});
