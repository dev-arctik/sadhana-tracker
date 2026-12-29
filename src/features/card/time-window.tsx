// src/features/card/time-window.tsx
// Small window to type a clock time as hour and minute, with am or pm unless the phone is set to 24 hours.
// It is our own because the library's picker changed the hour while it was being typed.
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { HelperText, Text, TextInput, useTheme } from 'react-native-paper';

import { AppWindow } from '@/ui/app-window';
import { ChoiceChips } from '@/ui/choice-chips';
import { fieldOutline, space } from '@/ui/theme';

import { type Half, readTime, splitTime } from './times';

const HALVES: { value: Half; label: string }[] = [
  { value: 'am', label: 'am' },
  { value: 'pm', label: 'pm' },
];

// time is what the window opens with. Nothing is given back until Set is touched.
type Props = { title: string; time: string; is24: boolean; onSave: (time: string) => void; onClose: () => void };

export function TimeWindow({ title, time, is24, onSave, onClose }: Props) {
  const { fonts } = useTheme();
  // Taken once. The setting could change while the window is open, and a typed 9 would then mean another time.
  const [start] = useState(() => splitTime(time, is24));
  const [hour, setHour] = useState(start.hour);
  const [minute, setMinute] = useState(start.minute);
  const [half, setHalf] = useState(start.half);
  const [wrong, setWrong] = useState(false);
  // Written out by hand, because the types of Paper and React Native do not agree on what a field is.
  const minuteField = useRef<{ focus: () => void } | null>(null);

  function save() {
    const typed = readTime(hour, minute, half);
    if (typed === null) return setWrong(true);
    onSave(typed);
    onClose();
  }

  // The fields keep exactly what was typed, also when that is nothing. It is only read when Set is touched.
  const type = (set: (text: string) => void) => (text: string) => {
    set(text);
    setWrong(false);
  };

  return (
    <AppWindow
      typing
      title={title}
      onClose={onClose}
      actions={[
        { label: 'Cancel', onPress: onClose },
        { label: 'Set', onPress: save },
      ]}>
      <View style={styles.fields}>
        <TextInput mode="outlined" outlineStyle={fieldOutline} label="Hour" accessibilityLabel="Hour" value={hour} onChangeText={type(setHour)} keyboardType="number-pad" maxLength={2} autoFocus selectTextOnFocus error={wrong} submitBehavior="submit" returnKeyType="next" onSubmitEditing={() => minuteField.current?.focus()} maxFontSizeMultiplier={1.5} style={[styles.field, { fontSize: fonts.headlineLarge.fontSize }]} />
        <Text variant="headlineLarge" accessibilityElementsHidden importantForAccessibility="no" maxFontSizeMultiplier={1.5}>
          :
        </Text>
        <TextInput ref={(field: unknown) => void (minuteField.current = field as { focus: () => void } | null)} mode="outlined" outlineStyle={fieldOutline} label="Minute" accessibilityLabel="Minute" value={minute} onChangeText={type(setMinute)} keyboardType="number-pad" maxLength={2} selectTextOnFocus error={wrong} onSubmitEditing={save} maxFontSizeMultiplier={1.5} style={[styles.field, { fontSize: fonts.headlineLarge.fontSize }]} />
      </View>
      {start.half && <ChoiceChips choices={HALVES} value={half} onChoose={setHalf} />}
      {wrong && (
        <HelperText type="error" padding="none" accessibilityLiveRegion="polite" style={[fonts.bodyMedium, styles.help]}>
          {`Write an hour from ${start.half ? '1 to 12' : '0 to 23'} and minutes from 0 to 59.`}
        </HelperText>
      )}
    </AppWindow>
  );
}

const styles = StyleSheet.create({
  fields: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  field: { flex: 1, textAlign: 'center' },
  help: { paddingVertical: 0 },
});
