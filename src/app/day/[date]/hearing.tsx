// src/app/day/[date]/hearing.tsx
// Fill in the lectures heard on one day: how long, and if wanted a link and notes.
import { StyleSheet } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { hearingKind } from '@/features/card/entries';
import { EntriesPage } from '@/features/card/entries-page';
import { LIMITS } from '@/features/card/limits';
import { MinutesPicker } from '@/features/card/minutes-picker';
import type { Draft, Hearing } from '@/features/card/types';
import { saveCard, useCard } from '@/features/card/use-card';
import { type CardDay, withCardDate } from '@/features/card/with-card-date';
import { TextField } from '@/ui/text-field';
import { space } from '@/ui/theme';

function HearingScreen({ date, today }: CardDay) {
  const { colors } = useTheme();
  const { hearing } = useCard(date);

  return (
    <EntriesPage<Draft<Hearing>, Hearing>
      date={date}
      today={today}
      name="hearing"
      title="Lecture hearing"
      kind={hearingKind}
      saveLabel="Save lecture"
      addSecondLabel="Add a second lecture"
      addMoreLabel="Add another lecture"
      removeLabel="Remove this lecture"
      stored={hearing}
      onSave={(entries) => saveCard(date, { hearing: entries })}>
      {({ minutes, notes, link }, change, problemOf) => (
        <>
          <MinutesPicker title="How long?" problem={problemOf('minutes')} value={minutes} choices={[15, 30, 45, 60]} onChange={(value) => change({ minutes: value })} />
          <TextField label="Link" max={LIMITS.link} problem={problemOf('link')} placeholder="Paste a link to the lecture" keyboardType="url" autoCapitalize="none" value={link ?? ''} onChangeText={(text) => change({ link: text })} />
          <TextField label="What did you hear?" max={LIMITS.notes} problem={problemOf('notes')} placeholder="Speaker, topic, or what stayed with you" multiline value={notes ?? ''} onChangeText={(text) => change({ notes: text })} />
          <Text variant="bodyMedium" style={[styles.hint, { color: colors.onSurfaceVariant }]}>Link and notes are optional.</Text>
        </>
      )}
    </EntriesPage>
  );
}

export default withCardDate(HearingScreen);

const styles = StyleSheet.create({
  hint: { marginTop: -space.m },
});
