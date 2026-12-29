// src/app/day/[date]/times.tsx
// Fill in the wake time of one day and the bed time of the night before it.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { IconButton, Text, TouchableRipple, useTheme } from 'react-native-paper';
import { TimePickerModal } from 'react-native-paper-dates';

import { checkTimes } from '@/features/card/limits';
import { sayMinutes } from '@/features/card/summary';
import { fromTime, minutesSlept, sayTime, toTime } from '@/features/card/times';
import { saveCard, useCard } from '@/features/card/use-card';
import { type CardDay, withCardDate } from '@/features/card/with-card-date';
import { longDate } from '@/lib/dates';
import { EditPage } from '@/ui/edit-page';

const DAY = 24 * 60;

type FieldProps = { label: string; value: string | null; startAt: string; onChange: (time: string | null) => void };

// startAt is only where the clock opens when nothing is filled in yet. It is never saved by itself.
function TimeField({ label, value, startAt, onChange }: FieldProps) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.box, { backgroundColor: colors.elevation.level3 }]}>
        <TouchableRipple borderless accessibilityRole="button" accessibilityLabel={`${label}. ${value ? sayTime(value) : 'Not filled yet'}`} onPress={() => setOpen(true)} style={styles.touch}>
          <Text style={value ? styles.time : [styles.empty, { color: colors.primary }]}>{value ? sayTime(value) : 'Add a time'}</Text>
        </TouchableRipple>
        {value && <IconButton icon="close" size={24} iconColor={colors.onSurfaceVariant} accessibilityLabel={`Clear: ${label}`} onPress={() => onChange(null)} style={styles.clear} />}
      </View>
      <TimePickerModal
        locale="en-GB"
        label={label}
        confirmLabel="OK"
        use24HourClock={false}
        visible={open}
        {...fromTime(value ?? startAt)}
        onDismiss={() => setOpen(false)}
        onConfirm={({ hours, minutes }) => {
          setOpen(false);
          onChange(toTime(hours, minutes));
        }}
      />
    </View>
  );
}

function TimesScreen({ date, today }: CardDay) {
  const { colors } = useTheme();
  const card = useCard(date);
  const [sleepTime, setSleepTime] = useState(card.sleepTime);
  const [wakeTime, setWakeTime] = useState(card.wakeTime);
  const [problem, setProblem] = useState<string | null>(null);
  const isToday = date === today;
  const changed = sleepTime !== card.sleepTime || wakeTime !== card.wakeTime;
  const slept = sleepTime && wakeTime ? minutesSlept(sleepTime, wakeTime) : null;

  function save() {
    // Saving a blank screen on a day that has nothing is most likely a slip, so it says what is missing.
    const message = !changed && !sleepTime && !wakeTime ? 'Add a time first.' : (checkTimes(sleepTime, wakeTime) ?? saveCard(date, { sleepTime, wakeTime }));
    setProblem(message);
    return message === null;
  }

  const set = (setTime: (time: string | null) => void) => (time: string | null) => {
    setTime(time);
    setProblem(null);
  };

  return (
    <EditPage title="Wake and sleep" subtitle={longDate(date, today)} saveLabel="Save times" changed={changed} problem={problem} onSave={save}>
      <TimeField label={isToday ? 'Went to bed last night' : 'Went to bed the night before'} value={sleepTime} startAt="22:00" onChange={set(setSleepTime)} />
      <TimeField label={isToday ? 'Woke up today' : 'Woke up that morning'} value={wakeTime} startAt="04:00" onChange={set(setWakeTime)} />
      {slept !== null && slept > 0 && slept <= DAY && <Text style={[styles.slept, { color: colors.onSurfaceVariant }]}>{`You slept ${sayMinutes(slept)}.`}</Text>}
    </EditPage>
  );
}

export default withCardDate(TimesScreen);

const styles = StyleSheet.create({
  field: { gap: 8 },
  label: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  box: { height: 88, borderRadius: 20, flexDirection: 'row', alignItems: 'center', overflow: 'hidden' },
  touch: { flex: 1, height: 88, justifyContent: 'center', paddingHorizontal: 24 },
  time: { fontSize: 44, lineHeight: 52, fontWeight: '600' },
  empty: { fontSize: 24, lineHeight: 30, fontWeight: '600' },
  clear: { width: 48, height: 48, margin: 0, marginRight: 12 },
  slept: { fontSize: 18, lineHeight: 24 },
});
