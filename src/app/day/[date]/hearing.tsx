// src/app/day/[date]/hearing.tsx
// Fill in the lectures heard on one day: how long, with a link, notes, or both.
import { StyleSheet } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { EntriesPage } from '@/features/card/entries-page';
import { checkHearing } from '@/features/card/limits';
import { MinutesPicker } from '@/features/card/minutes-picker';
import { sayHearing } from '@/features/card/summary';
import type { Draft, Hearing } from '@/features/card/types';
import { saveCard, useCard } from '@/features/card/use-card';
import { type CardDay, withCardDate } from '@/features/card/with-card-date';
import { TextField } from '@/ui/text-field';

const BLANK: Draft<Hearing> = { minutes: null, notes: null, link: null };

function HearingScreen({ date, today }: CardDay) {
  const { colors } = useTheme();
  const { hearing } = useCard(date);

  return (
    <EntriesPage<Draft<Hearing>, Hearing>
      date={date}
      today={today}
      title="Lecture hearing"
      saveLabel="Save lecture"
      addSecondLabel="Add a second lecture"
      addMoreLabel="Add another lecture"
      removeLabel="Remove this lecture"
      stored={hearing}
      blank={BLANK}
      isBlank={({ minutes, notes, link }) => minutes === null && !notes && !link}
      tidy={({ minutes, notes, link }) => ({ minutes, notes: notes?.trim() || null, link: link?.trim() || null })}
      check={checkHearing}
      say={(draft) => sayHearing([draft])}
      onSave={(entries) => saveCard(date, { hearing: entries })}>
      {({ minutes, notes, link }, change) => (
        <>
          <MinutesPicker value={minutes} choices={[15, 30, 45, 60]} onChange={(value) => change({ minutes: value })} />
          <TextField label="Link" placeholder="Paste a link to the lecture" keyboardType="url" autoCapitalize="none" value={link ?? ''} onChangeText={(text) => change({ link: text })} />
          <TextField label="What did you hear?" placeholder="Speaker, topic, or what stayed with you" multiline value={notes ?? ''} onChangeText={(text) => change({ notes: text })} />
          <Text style={[styles.hint, { color: colors.onSurfaceVariant }]}>Fill in the link, the notes, or both.</Text>
        </>
      )}
    </EntriesPage>
  );
}

export default withCardDate(HearingScreen);

const styles = StyleSheet.create({
  hint: { fontSize: 14, lineHeight: 19, marginTop: -12 },
});
