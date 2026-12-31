// src/ui/edit-page.tsx
// A page with one Save button at the bottom. It shows what is wrong when saving is refused, and asks before unsaved changes are thrown away or a change from another phone is replaced.
import { useNavigation, usePreventRemove } from 'expo-router';
import { type PropsWithChildren, useEffect, useState } from 'react';
import { Text, useTheme } from 'react-native-paper';

import { AppButton } from './app-button';
import { AppWindow } from './app-window';
import { Note } from './note';
import { goBack, Page } from './page';
import { DOUBLE_TAP, ignoreTaps } from './tap-guard';

// How long Back waits for the server. An answer can stay away for minutes on a bad connection, and nobody should be stuck on a page.
const LONGEST_WAIT = 10_000;

type Props = PropsWithChildren<{
  title: string;
  subtitle?: string;
  saveLabel: string;
  problem: string | null;
  // Whether something is unsaved, whether it was brought back from an earlier time, whether saving replaces a change from another phone, and what to call when it was saved or thrown away.
  edit: { changed: boolean; restored: boolean; replaces: boolean; finish: () => void };
  // Returns true when everything was saved, and then the page closes. A promise when the server has to say it.
  onSave: () => boolean | Promise<boolean>;
}>;

export function EditPage({ title, subtitle, saveLabel, problem, edit, onSave, children }: Props) {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [held, setHeld] = useState(false);
  const [leave, setLeave] = useState<{ go: () => void } | null>(null);
  const [choosing, setChoosing] = useState(false);

  // While the server is saving, Back does nothing at first: nobody could say yet whether leaving loses something. The page closes by itself when it was saved.
  const allowLeaving = usePreventRemove(edit.changed || busy, ({ repeat }) => {
    if (!held) setLeave({ go: repeat });
  });

  useEffect(() => {
    if (!held) return;
    const timer = setTimeout(() => setHeld(false), LONGEST_WAIT);
    return () => clearTimeout(timer);
  }, [held]);

  // The page stays a moment with the word "Saved". The Save button lies above the tab bar, so closing at once would let a second tap open a tab.
  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => {
      if (navigation.isFocused()) goBack();
    }, DOUBLE_TAP);
    return () => clearTimeout(timer);
  }, [saved, navigation]);

  function save() {
    setChoosing(false);
    if (saved) return;
    const answer = onSave();
    if (answer === true) finish();
    if (!(answer instanceof Promise)) return;
    setHeld(true);
    setBusy(true);
    void answer.then((isSaved) => {
      setHeld(false);
      setBusy(false);
      if (isSaved) finish();
    });
  }

  function finish() {
    ignoreTaps();
    edit.finish();
    allowLeaving();
    setSaved(true);
  }

  // Throws away what was changed here and closes the page.
  function leaveNow(go: () => void) {
    edit.finish();
    allowLeaving();
    setLeave(null);
    setChoosing(false);
    go();
  }

  return (
    <Page
      title={title}
      subtitle={subtitle}
      footer={
        <>
          {problem && (
            <Text variant="bodyLarge" accessibilityLiveRegion="assertive" style={{ color: colors.error }}>
              {problem}
            </Text>
          )}
          <AppButton look="filled" icon={saved ? 'check' : undefined} label={saved ? 'Saved' : saveLabel} busy={busy} onPress={edit.replaces ? () => setChoosing(true) : save} />
        </>
      }>
      {edit.restored && edit.changed && <Note text={`You had not saved this yet. Touch “${saveLabel}” to keep it.`} />}
      {children}
      {leave && (
        <AppWindow
          title="Leave without saving?"
          onClose={() => setLeave(null)}
          actions={[
            { label: 'Stay', onPress: () => setLeave(null) },
            { label: 'Leave', onPress: () => leaveNow(leave.go) },
          ]}>
          <Text variant="bodyLarge">What you changed on this screen will be lost.</Text>
        </AppWindow>
      )}
      {/* Asked at Save and not written on the page, where someone who has scrolled down would not see it. */}
      {choosing && edit.replaces && (
        <AppWindow
          title="Which one do you want to keep?"
          onClose={() => setChoosing(false)}
          actions={[
            { label: 'Keep the other', onPress: () => leaveNow(goBack) },
            { label: 'Keep mine', onPress: save },
          ]}>
          <Text variant="bodyLarge">This was also changed on another phone after you began. Only one of the two can stay.</Text>
        </AppWindow>
      )}
    </Page>
  );
}
