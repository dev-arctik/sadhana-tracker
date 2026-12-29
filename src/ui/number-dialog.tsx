// src/ui/number-dialog.tsx
// Small window to type a whole number. It stays open with a message when the number is not allowed.
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { HelperText, TextInput, useTheme } from 'react-native-paper';

import { AppWindow } from './app-window';
import { fieldOutline, space } from './theme';

export type NumberQuestion = {
  title: string;
  about?: string;
  value: number | null;
  // "Save" only where the number is stored at once. "Set" where the page behind still has to be saved.
  action: 'Save' | 'Set';
  // Shown under the field, for example that it may stay empty.
  hint?: string;
  // Returns the message to show, or null when the number was accepted. An empty field gives null.
  onSave: (value: number | null) => string | null;
};

export function NumberDialog({ title, about, value, action, hint, onSave, onClose }: NumberQuestion & { onClose: () => void }) {
  const { fonts } = useTheme();
  const [text, setText] = useState(value === null ? '' : String(value));
  const [problem, setProblem] = useState<string | null>(null);
  const help = problem ?? hint;

  function save() {
    const typed = text.trim();
    const message = typed === '' || /^\d+$/.test(typed) ? onSave(typed === '' ? null : Number(typed)) : 'Write a whole number, such as 16.';
    if (message) setProblem(message);
    else onClose();
  }

  return (
    <AppWindow
      typing
      title={title}
      about={about}
      onClose={onClose}
      actions={[
        { label: 'Cancel', onPress: onClose },
        { label: action, onPress: save },
      ]}>
      {/* 0 takes away the library's own limit, so the number grows with the phone's text size like everything else. */}
      <TextInput mode="outlined" outlineStyle={fieldOutline} maxFontSizeMultiplier={0} accessibilityLabel={title} value={text} onChangeText={setText} onSubmitEditing={save} keyboardType="number-pad" autoFocus selectTextOnFocus error={problem !== null} />
      {help && (
        <HelperText type={problem ? 'error' : 'info'} padding="none" accessibilityLiveRegion="polite" style={[fonts.bodyMedium, styles.help]}>
          {help}
        </HelperText>
      )}
    </AppWindow>
  );
}

const styles = StyleSheet.create({
  help: { paddingVertical: 0, marginTop: -space.s },
});
