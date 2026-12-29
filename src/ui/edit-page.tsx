// src/ui/edit-page.tsx
// A page with one Save button at the bottom. It shows what is wrong when saving is refused, and asks before unsaved changes are thrown away.
import { useNavigation, usePreventRemove } from 'expo-router';
import { type PropsWithChildren, useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { AppButton } from './app-button';
import { AppWindow } from './app-window';
import { goBack, Page } from './page';
import { DOUBLE_TAP, ignoreTaps } from './tap-guard';
import { radius, space } from './theme';

type Props = PropsWithChildren<{
  title: string;
  subtitle?: string;
  saveLabel: string;
  problem: string | null;
  // Whether something is unsaved, whether it was brought back from an earlier time, and what to call when it was saved or thrown away.
  edit: { changed: boolean; restored: boolean; finish: () => void };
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
      {edit.restored && edit.changed && <Text variant="bodyLarge" style={[styles.note, { backgroundColor: colors.secondaryContainer, color: colors.onSecondaryContainer }]}>{`You had not saved this yet. Touch “${saveLabel}” to keep it.`}</Text>}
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

const styles = StyleSheet.create({
  note: { borderRadius: radius.medium, paddingHorizontal: space.l, paddingVertical: space.m },
});
