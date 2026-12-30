// src/app/day/[date]/times.tsx
// Fill in the wake time of one day and the bed time of the night before it.
import { useState } from 'react';
import { Text, useTheme } from 'react-native-paper';

import { checkTimes } from '@/features/card/limits';
import { sayMinutes } from '@/features/card/summary';
import { TimeField } from '@/features/card/time-field';
import { minutesSlept } from '@/features/card/times';
import { saveCard, useCard } from '@/features/card/use-card';
import { useDraft } from '@/features/card/use-draft';
import { type CardDay, withCardDate } from '@/features/card/with-card-date';
import { longDate } from '@/lib/dates';
import { useIs24Hour } from '@/lib/use-24-hour';
import { EditPage } from '@/ui/edit-page';

function TimesScreen({ date, today }: CardDay) {
  const { colors } = useTheme();
  const card = useCard(date);
  const is24 = useIs24Hour();
  const start = { sleepTime: card.sleepTime, wakeTime: card.wakeTime };
  const { value, setValue, edit } = useDraft({ path: `/day/${date}/times`, title: 'Wake and sleep', date }, start, JSON.stringify);
  const { sleepTime, wakeTime } = value;
  const [problem, setProblem] = useState<string | null>(null);
  // A phone that could not save is not a mistake in one of the fields.
  const wrong = (!sleepTime && !wakeTime) || checkTimes(sleepTime, wakeTime) ? problem : null;
  const isToday = date === today;
  const slept = sleepTime && wakeTime && !checkTimes(sleepTime, wakeTime) ? minutesSlept(sleepTime, wakeTime) : null;

  function save() {
    // Saving a blank screen on a day that has nothing is most likely a slip, so it says what is missing.
    const message = !edit.changed && !sleepTime && !wakeTime ? 'Add a time first.' : (checkTimes(sleepTime, wakeTime, is24) ?? saveCard(date, value));
    setProblem(message);
    return message === null;
  }

  const set = (part: 'sleepTime' | 'wakeTime') => (time: string | null) => {
    setValue((now) => ({ ...now, [part]: time }));
    setProblem(null);
  };

  return (
    <EditPage title="Wake and sleep" subtitle={longDate(date, today)} saveLabel="Save times" problem={problem} edit={edit} onSave={save}>
      <TimeField label={isToday ? 'Went to bed last night' : 'Went to bed the night before'} problem={wrong} value={sleepTime} startAt="22:00" onChange={set('sleepTime')} onClear={() => set('sleepTime')(null)} />
      <TimeField label={isToday ? 'Woke up today' : 'Woke up that morning'} problem={wrong} value={wakeTime} startAt="04:00" onChange={set('wakeTime')} onClear={() => set('wakeTime')(null)} />
      {slept !== null && <Text variant="bodyLarge" style={{ color: colors.onSurfaceVariant }}>{`You slept ${sayMinutes(slept)}.`}</Text>}
    </EditPage>
  );
}

export default withCardDate(TimesScreen);
