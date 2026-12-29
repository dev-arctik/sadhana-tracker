// src/app/day/[date]/phone-waste.tsx
// Fill in the time wasted on the phone on one day.
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { MinutesPicker } from '@/features/card/minutes-picker';
import { saveCard, useCard } from '@/features/card/use-card';
import { useDraft } from '@/features/card/use-draft';
import { type CardDay, withCardDate } from '@/features/card/with-card-date';
import { longDate } from '@/lib/dates';
import { EditPage } from '@/ui/edit-page';

function PhoneWasteScreen({ date, today }: CardDay) {
  const { colors } = useTheme();
  const { phoneWasteMinutes } = useCard(date);
  const { value: minutes, setValue: setMinutes, edit } = useDraft({ path: `/day/${date}/phone-waste`, title: 'Phone waste', date }, phoneWasteMinutes, (value) => value !== phoneWasteMinutes);
  const [problem, setProblem] = useState<string | null>(null);

  function save() {
    // Saving a blank screen on a day that has nothing is most likely a slip, so it says what is missing.
    const message = minutes === null && phoneWasteMinutes === null ? 'Add the time first. Choose None if there was no wasted time.' : saveCard(date, { phoneWasteMinutes: minutes });
    setProblem(message);
    return message === null;
  }

  return (
    <EditPage title="Phone waste" subtitle={longDate(date, today)} saveLabel="Save phone waste" problem={problem} edit={edit} onSave={save}>
      <Text style={[styles.intro, { color: colors.onSurfaceVariant }]}>{`Time on your phone ${date === today ? 'today' : 'that day'} that you wish you had used better.`}</Text>
      <MinutesPicker
        problem={minutes === null ? problem : null}
        value={minutes}
        choices={[0, 15, 30, 60]}
        zeroLabel="None"
        onChange={(value) => {
          setMinutes(value);
          setProblem(null);
        }}
      />
    </EditPage>
  );
}

export default withCardDate(PhoneWasteScreen);

const styles = StyleSheet.create({
  intro: { fontSize: 16, lineHeight: 22 },
});
