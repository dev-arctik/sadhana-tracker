// src/features/card/time-window.tsx
// Small window to type a clock time as hour, minute, and am or pm.
// It is our own because the picker of react-native-paper-dates changed the hour while it was being typed.
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { HelperText, Text, TextInput } from 'react-native-paper';

import { AppWindow } from '@/ui/app-window';
import { ChoiceChips } from '@/ui/choice-chips';

import { type Half, readTime, splitTime } from './times';

const HALVES: { value: Half; label: string }[] = [
  { value: 'am', label: 'am' },
  { value: 'pm', label: 'pm' },
];

// time is what the window opens with. Nothing is given back until OK is touched.
type Props = { title: string; time: string; onSave: (time: string) => void; onClose: () => void };

export function TimeWindow({ title, time, onSave, onClose }: Props) {
  const start = splitTime(time);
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

  // The fields keep exactly what was typed, also when that is nothing. It is only read when OK is touched.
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
        { label: 'OK', onPress: save },
      ]}>
      <View style={styles.fields}>
        <TextInput mode="outlined" label="Hour" accessibilityLabel="Hour" value={hour} onChangeText={type(setHour)} keyboardType="number-pad" maxLength={2} autoFocus selectTextOnFocus error={wrong} submitBehavior="submit" returnKeyType="next" onSubmitEditing={() => minuteField.current?.focus()} maxFontSizeMultiplier={1.5} style={styles.field} />
        <Text accessibilityElementsHidden importantForAccessibility="no" maxFontSizeMultiplier={1.5} style={styles.colon}>
          :
        </Text>
        <TextInput ref={(field: unknown) => void (minuteField.current = field as { focus: () => void } | null)} mode="outlined" label="Minute" accessibilityLabel="Minute" value={minute} onChangeText={type(setMinute)} keyboardType="number-pad" maxLength={2} selectTextOnFocus error={wrong} onSubmitEditing={save} maxFontSizeMultiplier={1.5} style={styles.field} />
      </View>
      <ChoiceChips choices={HALVES} value={half} onChoose={setHalf} />
      {wrong && (
        <HelperText type="error" padding="none" accessibilityLiveRegion="polite" style={styles.help}>
          Write an hour from 1 to 12 and minutes from 0 to 59.
        </HelperText>
      )}
    </AppWindow>
  );
}

const styles = StyleSheet.create({
  fields: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  field: { flex: 1, fontSize: 32, textAlign: 'center' },
  colon: { fontSize: 32, lineHeight: 40, fontWeight: '600' },
  help: { fontSize: 14, lineHeight: 19, paddingVertical: 0 },
});
