// src/app/goal.tsx
// Change the daily mala goal. The new goal counts from today's card on, earlier days keep the goal they had.
import { useState } from 'react';
import { Text, useTheme } from 'react-native-paper';

import { GoalPicker } from '@/features/card/goal-picker';
import { saveGoal, useGoal } from '@/features/card/use-card';
import { useDraft } from '@/features/card/use-draft';
import { useToday } from '@/lib/use-today';
import { EditPage } from '@/ui/edit-page';

export default function GoalScreen() {
  const { colors } = useTheme();
  const stored = useGoal(useToday());
  const { value: goal, setValue: setGoal, edit } = useDraft({ path: '/goal', title: 'Your daily mala goal', date: null }, stored, (value) => value !== stored);
  const [problem, setProblem] = useState<string | null>(null);

  function save() {
    const message = goal === stored ? null : saveGoal(goal);
    setProblem(message);
    return message === null;
  }

  return (
    <EditPage title="Your daily mala goal" saveLabel="Save goal" problem={problem} edit={edit} onSave={save}>
      <Text variant="bodyLarge" style={{ color: colors.onSurfaceVariant }}>A day counts for your streak when you reach this number. The new goal counts from today. Earlier days stay as they are.</Text>
      <GoalPicker goal={goal} onChange={setGoal} />
    </EditPage>
  );
}
