// src/ui/edit-page.tsx
// A page with one Save button at the bottom. It shows what is wrong when saving is refused, and asks before unsaved changes are thrown away.
import { useNavigation, usePreventRemove } from 'expo-router';
import { type PropsWithChildren, useEffect, useState } from 'react';
import { Text, useTheme } from 'react-native-paper';

import { AppButton } from './app-button';
import { AppWindow } from './app-window';
import { Note } from './note';
import { goBack, Page } from './page';
import { DOUBLE_TAP, ignoreTaps } from './tap-guard';

type Props = PropsWithChildren<{
  title: string;
  subtitle?: string;
  saveLabel: string;
  problem: string | null;
  // Whether something is unsaved, whether it was brought back from an earlier time, whether saving replaces a change from another phone, and what to call when it was saved or thrown away.
  edit: { changed: boolean; restored: boolean; replaces: boolean; finish: () => void };
  // Returns true when everything was saved, and then the page closes.
  onSave: () => boolean;
}>;

export function EditPage({ title, subtitle, saveLabel, problem, edit, onSave, children }: Props) {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const [saved, setSaved] = useState(false);
  const [leave, setLeave] = useState<{ go: () => void } | null>(null);

  const allowLeaving = usePreventRemove(edit.changed, ({ repeat }) => setLeave({ go: repeat }));

  // The page stays a moment with the word "Saved". The Save button lies above the tab bar, so closing at once would let a second tap open a tab.
  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => {
      if (navigation.isFocused()) goBack();
    }, DOUBLE_TAP);
    return () => clearTimeout(timer);
  }, [saved, navigation]);

  function save() {
    if (saved || !onSave()) return;
    ignoreTaps();
    edit.finish();
    allowLeaving();
    setSaved(true);
  }

  function leaveNow() {
    const { go } = leave!;
    edit.finish();
    allowLeaving();
    setLeave(null);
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
          <AppButton look="filled" icon={saved ? 'check' : undefined} label={saved ? 'Saved' : saveLabel} onPress={save} />
        </>
      }>
      {edit.replaces && <Note text={`This was changed on another phone meanwhile. “${saveLabel}” replaces that with what you see here. To keep the other one, go back without saving.`} />}
      {edit.restored && edit.changed && !edit.replaces && <Note text={`You had not saved this yet. Touch “${saveLabel}” to keep it.`} />}
      {children}
      {leave && (
        <AppWindow
          title="Leave without saving?"
          onClose={() => setLeave(null)}
          actions={[
            { label: 'Stay', onPress: () => setLeave(null) },
            { label: 'Leave', onPress: leaveNow },
          ]}>
          <Text variant="bodyLarge">What you changed on this screen will be lost.</Text>
        </AppWindow>
      )}
    </Page>
  );
}
