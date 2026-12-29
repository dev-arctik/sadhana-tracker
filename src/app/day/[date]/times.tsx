// src/app/day/[date]/times.tsx
// Fill in the wake time of one day and the bed time of the night before it.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { IconButton, Text, TouchableRipple, useTheme } from 'react-native-paper';

import { checkTimes } from '@/features/card/limits';
import { sayMinutes } from '@/features/card/summary';
import { TimeWindow } from '@/features/card/time-window';
import { minutesSlept, sayTime } from '@/features/card/times';
import { saveCard, useCard } from '@/features/card/use-card';
import { useDraft } from '@/features/card/use-draft';
import { type CardDay, withCardDate } from '@/features/card/with-card-date';
import { longDate } from '@/lib/dates';
import { useIs24Hour } from '@/lib/use-24-hour';
import { EditPage } from '@/ui/edit-page';
import { FieldLabel } from '@/ui/field-label';

type FieldProps = { label: string; problem: string | null; value: string | null; startAt: string; onChange: (time: string | null) => void };

// startAt is only what the window opens with when nothing is filled in yet. It is never saved by itself.
function TimeField({ label, problem, value, startAt, onChange }: FieldProps) {
  const { colors } = useTheme();
  const is24 = useIs24Hour();
  const [open, setOpen] = useState(false);

  return (
    <View style={styles.field}>
      <FieldLabel label={label} wrong={problem !== null} />
      <View style={[styles.box, { backgroundColor: colors.elevation.level3 }]}>
        <TouchableRipple borderless accessibilityRole="button" accessibilityLabel={[label, value ? sayTime(value, is24) : 'Not filled yet', problem].filter(Boolean).join('. ')} onPress={() => setOpen(true)} style={styles.touch}>
          <Text style={value ? styles.time : [styles.empty, { color: colors.primary }]}>{value ? sayTime(value, is24) : 'Add a time'}</Text>
        </TouchableRipple>
        {value && <IconButton icon="close" size={24} iconColor={colors.onSurfaceVariant} accessibilityLabel={`Clear: ${label}`} onPress={() => onChange(null)} style={styles.clear} />}
      </View>
      {open && <TimeWindow is24={is24} title={label} time={value ?? startAt} onSave={onChange} onClose={() => setOpen(false)} />}
    </View>
  );
}

function TimesScreen({ date, today }: CardDay) {
  const { colors } = useTheme();
  const card = useCard(date);
  const is24 = useIs24Hour();
  const start = { sleepTime: card.sleepTime, wakeTime: card.wakeTime };
  const { value, setValue, edit } = useDraft({ path: `/day/${date}/times`, title: 'Wake and sleep', date }, start, (times) => times.sleepTime !== card.sleepTime || times.wakeTime !== card.wakeTime);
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
      <TimeField label={isToday ? 'Went to bed last night' : 'Went to bed the night before'} problem={wrong} value={sleepTime} startAt="22:00" onChange={set('sleepTime')} />
      <TimeField label={isToday ? 'Woke up today' : 'Woke up that morning'} problem={wrong} value={wakeTime} startAt="04:00" onChange={set('wakeTime')} />
      {slept !== null && <Text style={[styles.slept, { color: colors.onSurfaceVariant }]}>{`You slept ${sayMinutes(slept)}.`}</Text>}
    </EditPage>
  );
}

export default withCardDate(TimesScreen);

const styles = StyleSheet.create({
  field: { gap: 8 },
  box: { minHeight: 88, borderRadius: 20, flexDirection: 'row', alignItems: 'center', overflow: 'hidden' },
  touch: { flex: 1, minHeight: 88, justifyContent: 'center', paddingHorizontal: 24 },
  time: { fontSize: 44, lineHeight: 52, fontWeight: '600' },
  empty: { fontSize: 24, lineHeight: 30, fontWeight: '600' },
  clear: { width: 48, height: 48, margin: 0, marginRight: 12 },
  slept: { fontSize: 18, lineHeight: 24 },
});
