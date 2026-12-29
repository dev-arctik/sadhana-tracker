// src/app/goal.tsx
// Change the daily mala goal. The new goal counts from today's card on, earlier days keep the goal they had.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { checkGoal, LIMITS } from '@/features/card/limits';
import { saveGoal, useGoal } from '@/features/card/use-card';
import { useDraft } from '@/features/card/use-draft';
import { useToday } from '@/lib/use-today';
import { ChoiceChips } from '@/ui/choice-chips';
import { EditPage } from '@/ui/edit-page';
import { Stepper } from '@/ui/stepper';

const COMMON = [1, 4, 8, 16].map((value) => ({ value, label: String(value) }));

export default function GoalScreen() {
  const { colors } = useTheme();
  const stored = useGoal(useToday());
  const { value: goal, setValue: setGoal, edit } = useDraft({ path: '/goal', title: 'Your daily mala goal', date: null }, stored, (value) => value !== stored);
  const [problem, setProblem] = useState<string | null>(null);
  const unit = goal === 1 ? 'round a day' : 'rounds a day';

  function save() {
    const message = goal === stored ? null : saveGoal(goal);
    setProblem(message);
    return message === null;
  }

  return (
    <EditPage title="Your daily mala goal" saveLabel="Save goal" problem={problem} edit={edit} onSave={save}>
      <Text style={[styles.text, { color: colors.onSurfaceVariant }]}>A day counts for your streak when you reach this number. The new goal counts from today. Earlier days stay as they are.</Text>
      <View style={[styles.box, { backgroundColor: colors.elevation.level2 }]}>
        <Stepper
          size={64}
          valueLabel={`${goal} ${unit}`}
          lessLabel="One less"
          moreLabel="One more"
          onLess={() => setGoal(Math.max(1, goal - 1))}
          onMore={() => setGoal(Math.min(LIMITS.goal, goal + 1))}
          question={{
            title: 'Rounds a day',
            value: goal,
            action: 'Set',
            onSave: (value) => {
              const message = checkGoal(value ?? 0);
              if (!message && value) setGoal(value);
              return message;
            },
          }}>
          <Text style={styles.goal}>{goal}</Text>
          <Text style={[styles.text, { color: colors.onSurfaceVariant }]}>{unit}</Text>
        </Stepper>
      </View>
      <View style={styles.common}>
        <Text accessibilityRole="header" style={styles.title}>
          Common goals
        </Text>
        <ChoiceChips choices={COMMON} value={goal} onChoose={setGoal} />
      </View>
    </EditPage>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: 16, lineHeight: 22 },
  box: { borderRadius: 24, paddingHorizontal: 24, paddingVertical: 40 },
  goal: { fontSize: 88, lineHeight: 96, fontWeight: '600' },
  common: { gap: 12 },
  title: { fontSize: 18, lineHeight: 24, fontWeight: '600' },
});
