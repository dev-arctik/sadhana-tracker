// src/features/card/draft-notice.tsx
// Box at the top of the Today tab for things that were typed but not saved, for example because Android closed the app. Each can be continued or discarded.
import type { Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { longDate } from '@/lib/dates';
import { AppButton } from '@/ui/app-button';
import { AppWindow } from '@/ui/app-window';
import { openScreen } from '@/ui/tap-guard';

import type { DraftPlace } from './draft-store';
import { discardDraft, useDrafts } from './use-draft';

// More than this would push the rounds off the screen.
const SHOWN = 2;

export function DraftNotice({ today }: { today: string }) {
  const { colors } = useTheme();
  const [showAll, setShowAll] = useState(false);
  const [discarding, setDiscarding] = useState<DraftPlace | null>(null);
  // A later day cannot be opened yet. It can only come from a phone whose clock was once ahead.
  const drafts = useDrafts().filter(({ date }) => date === null || date <= today);
  const name = ({ title, date }: DraftPlace) => (date === null ? title : `${title}, ${longDate(date, today)}`);
  const colour = { color: colors.onSecondaryContainer };

  if (drafts.length === 0) return null;

  return (
    <View style={[styles.box, { backgroundColor: colors.secondaryContainer }]}>
      <Text accessibilityRole="header" style={[styles.title, colour]}>
        Not saved yet
      </Text>
      {(showAll ? drafts : drafts.slice(0, SHOWN)).map((draft) => (
        <View key={draft.path}>
          <Text style={[styles.text, colour]}>{name(draft)}</Text>
          <View style={styles.actions}>
            <AppButton label="Continue" spokenLabel={`Continue: ${name(draft)}`} onPress={() => openScreen(draft.path as Href)} />
            <AppButton label="Discard" spokenLabel={`Discard: ${name(draft)}`} look="quiet" onPress={() => setDiscarding(draft)} />
          </View>
        </View>
      ))}
      {drafts.length > SHOWN && <AppButton label={showAll ? 'Show fewer' : `Show all ${drafts.length}`} onPress={() => setShowAll(!showAll)} style={styles.all} />}
      {discarding && (
        <AppWindow
          title="Discard this?"
          onClose={() => setDiscarding(null)}
          actions={[
            { label: 'Keep it', onPress: () => setDiscarding(null) },
            {
              label: 'Discard',
              onPress: () => {
                discardDraft(discarding.path);
                setDiscarding(null);
              },
            },
          ]}>
          <Text style={styles.text}>{`What you filled in but did not save will be lost: ${name(discarding)}.`}</Text>
        </AppWindow>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginHorizontal: 16, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 4, borderRadius: 24, gap: 6 },
  title: { fontSize: 18, lineHeight: 24, fontWeight: '600' },
  text: { fontSize: 16, lineHeight: 22 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginLeft: -12 },
  all: { alignSelf: 'flex-start', marginLeft: -12 },
});
