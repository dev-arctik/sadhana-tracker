// src/ui/edit-page.tsx
// A page with one Save button at the bottom. It shows what is wrong when saving is refused, and asks before unsaved changes are thrown away.
import { usePreventRemove } from 'expo-router';
import { type PropsWithChildren, useState } from 'react';
import { StyleSheet } from 'react-native';
import { Button, Dialog, Portal, Text, useTheme } from 'react-native-paper';

import { goBack, Page } from './page';

type Props = PropsWithChildren<{
  title: string;
  subtitle?: string;
  saveLabel: string;
  changed: boolean;
  problem: string | null;
  // Returns true when everything was saved, and then the page closes.
  onSave: () => boolean;
}>;

export function EditPage({ title, subtitle, saveLabel, changed, problem, onSave, children }: Props) {
  const { colors } = useTheme();
  const [saved, setSaved] = useState(false);
  const [leave, setLeave] = useState<{ go: () => void } | null>(null);
  const [asking, setAsking] = useState(false);

  const allowLeaving = usePreventRemove(changed && !saved, ({ repeat }) => {
    setLeave({ go: repeat });
    setAsking(true);
  });

  function save() {
    if (!onSave()) return;
    setSaved(true);
    allowLeaving();
    goBack();
  }

  return (
    <Page
      title={title}
      subtitle={subtitle}
      footer={
        <>
          {problem && (
            <Text accessibilityLiveRegion="assertive" style={[styles.problem, { color: colors.error }]}>
              {problem}
            </Text>
          )}
          <Button mode="contained" onPress={save} contentStyle={styles.button} labelStyle={styles.label}>
            {saveLabel}
          </Button>
        </>
      }>
      {children}
      <Portal>
        <Dialog visible={asking} onDismiss={() => setAsking(false)}>
          <Dialog.Title>Leave without saving?</Dialog.Title>
          <Dialog.Content>
            <Text style={styles.problem}>What you changed on this screen will be lost.</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setAsking(false)}>Stay</Button>
            <Button
              onPress={() => {
                setSaved(true);
                setAsking(false);
                leave?.go();
              }}>
              Leave
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </Page>
  );
}

const styles = StyleSheet.create({
  problem: { fontSize: 16, lineHeight: 22 },
  button: { height: 48 },
  label: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
});
