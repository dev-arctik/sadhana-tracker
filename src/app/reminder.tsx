// src/app/reminder.tsx
// Turn the evening reminder on or off and choose its time. When the phone does not allow notifications, the page says so and leads to the phone's settings.
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { reminders } from '@/features/account/account';
import { TimeField } from '@/features/card/time-field';
import { useReminder } from '@/features/reminder/use-reminder';
import { sayReminder } from '@/features/reminder/words';
import { useToday } from '@/lib/use-today';
import { AppButton } from '@/ui/app-button';
import { Note } from '@/ui/note';
import { goBack, Page } from '@/ui/page';
import { ignoreTaps } from '@/ui/tap-guard';
import { radius, space } from '@/ui/theme';

const USUAL_TIME = '21:00';

export default function ReminderScreen() {
  const { colors } = useTheme();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const today = useToday();
  const reminder = useReminder();
  const [time, setTime] = useState(reminder?.time ?? USUAL_TIME);
  const [busy, setBusy] = useState(false);
  // The person has touched "Turn on reminder" and the phone said no. When they allow it in the phone's settings, it turns on by itself.
  const [isWanted, setWanted] = useState(false);
  const permission = reminder?.permission ?? null;
  const isOn = reminder?.time != null;
  const isRefused = permission === 'refused' || (permission === 'canAsk' && (isWanted || isOn));
  const quiet = { color: colors.onSurfaceVariant };

  function turnOn() {
    if (busy) return;
    setBusy(true);
    setWanted(false);
    reminders
      .turnOn(time, from === 'today' ? 'today' : 'settings')
      .then((worked) => {
        if (worked) close();
        else setWanted(true);
      })
      .catch(console.error)
      .finally(() => setBusy(false));
  }

  function close() {
    ignoreTaps();
    goBack();
  }

  useEffect(() => {
    if (!isWanted) return;
    return reminders.subscribe(() => {
      if (reminders.getState().reminder?.permission === 'granted') turnOn();
    });
  });

  // Asking Android a second time is left to the person, so this leads to the phone's settings.
  function openPhoneSettings() {
    setWanted(true);
    Linking.openSettings().catch(console.error);
  }

  function turnOff() {
    reminders.turnOff();
    close();
  }

  const { title, body } = sayReminder(today);
  const footer = isRefused ? (
    <>
      <Note text="Your phone does not allow notifications for this app, so the reminder cannot come." />
      <AppButton look="filled" label="Open phone settings" onPress={openPhoneSettings} />
      {isOn ? <AppButton danger label="Turn off reminder" onPress={turnOff} /> : <AppButton look="quiet" label="Not now" onPress={close} />}
    </>
  ) : (
    <>
      <AppButton look="filled" busy={busy} label={isOn ? 'Save time' : 'Turn on reminder'} onPress={turnOn} />
      {isOn ? <AppButton danger label="Turn off reminder" onPress={turnOff} /> : <AppButton look="quiet" label="Not now" onPress={close} />}
    </>
  );

  return (
    <Page title="Evening reminder" footer={footer}>
      <Text variant="bodyLarge" style={quiet}>It comes only when the card is still empty.</Text>
      <View style={styles.part}>
        <TimeField label="Remind me at" value={time} startAt={USUAL_TIME} onChange={setTime} />
        <Text variant="bodyMedium" style={quiet}>It can come a little later than this time.</Text>
      </View>
      <View style={styles.part}>
        <Text variant="titleMedium">This is what you will see</Text>
        <View accessible style={[styles.example, { backgroundColor: colors.elevation.level2 }]}>
          <Text variant="titleMedium">{title}</Text>
          <Text variant="bodyLarge" style={quiet}>{body}</Text>
        </View>
      </View>
      {permission === 'canAsk' && !isRefused && <Text variant="bodyLarge" style={quiet}>Android will ask if the app may send notifications.</Text>}
    </Page>
  );
}

const styles = StyleSheet.create({
  part: { gap: space.s },
  example: { borderRadius: radius.largeIncreased, padding: space.l, gap: space.xs },
});
