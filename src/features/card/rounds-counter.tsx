// src/features/card/rounds-counter.tsx
// Fills in the rounds of one day with plus and minus, or by typing the number. Every touch is saved at once.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { longDate } from '@/lib/dates';
import { Stepper } from '@/ui/stepper';
import { useAppTheme } from '@/ui/theme';

import { ProgressBar } from './progress-bar';
import { sayRounds } from './summary';
import type { Card } from './types';
import { saveCard, stepRounds } from './use-card';

export function RoundsCounter({ card, today }: { card: Card; today: string }) {
  const { colors } = useAppTheme();
  const { date, rounds, malaGoal } = card;
  // Kept with its day, because this counter moves on to the next day at 2 am.
  const [problem, setProblem] = useState<{ date: string; message: string | null } | null>(null);
  const message = problem?.date === date ? problem.message : null;

  function save(value: number | null) {
    const refused = saveCard(date, { rounds: value });
    if (!refused) setProblem(null);
    return refused;
  }

  return (
    <>
      <Stepper
        valueLabel={rounds === null ? `Rounds not filled yet, goal ${malaGoal}` : `${rounds} of ${malaGoal} rounds`}
        lessLabel="One round less"
        moreLabel="One round more"
        onLess={() => setProblem({ date, message: stepRounds(date, -1) })}
        onMore={() => setProblem({ date, message: stepRounds(date, 1) })}
        question={{ title: 'Mala rounds', about: longDate(date, today), value: rounds, action: 'Save', hint: 'Leave it empty if you do not want to fill it in. Write 0 if you did none.', onSave: save }}>
        <View style={styles.number}>
          <Text style={[styles.done, rounds === null && { color: colors.onSurfaceVariant }]}>{rounds ?? '–'}</Text>
          <Text style={[styles.goal, { color: colors.onSurfaceVariant }]}>of {malaGoal}</Text>
        </View>
      </Stepper>
      <ProgressBar card={card} />
      <Text accessibilityLiveRegion="polite" style={[styles.line, message !== null && { color: colors.error }]}>
        {message ?? sayRounds(card, 'full')}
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
