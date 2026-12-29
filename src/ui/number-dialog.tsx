// src/ui/number-dialog.tsx
// Small window to type a whole number. It stays open with a message when the number is not allowed.
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Button, Dialog, HelperText, Portal, TextInput } from 'react-native-paper';

export type NumberQuestion = {
  title: string;
  value: number | null;
  // Shown under the field, for example that it may stay empty.
  hint?: string;
  // Returns the message to show, or null when the number was accepted. An empty field gives null.
  onSave: (value: number | null) => string | null;
};

export function NumberDialog({ title, value, hint, onSave, onClose }: NumberQuestion & { onClose: () => void }) {
  const [text, setText] = useState(value === null ? '' : String(value));
  const [problem, setProblem] = useState<string | null>(null);

  function save() {
    const typed = text.trim();
    const message = typed === '' || /^\d+$/.test(typed) ? onSave(typed === '' ? null : Number(typed)) : 'Write a whole number, such as 16.';
    if (message) setProblem(message);
    else onClose();
  }

  return (
    <Portal>
      <Dialog visible onDismiss={onClose} style={styles.dialog}>
        <Dialog.Title>{title}</Dialog.Title>
        <Dialog.Content>
          <TextInput mode="outlined" accessibilityLabel={title} value={text} onChangeText={setText} onSubmitEditing={save} keyboardType="number-pad" autoFocus selectTextOnFocus error={problem !== null} />
          <HelperText type={problem ? 'error' : 'info'} padding="none" accessibilityLiveRegion="polite" style={styles.help}>
            {problem ?? hint ?? ''}
          </HelperText>
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onClose}>Cancel</Button>
          <Button onPress={save}>Save</Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  // Sits high on the screen so the keyboard does not cover its buttons.
  dialog: { position: 'absolute', left: 0, right: 0, top: 96 },
  help: { fontSize: 14, lineHeight: 19 },
});
