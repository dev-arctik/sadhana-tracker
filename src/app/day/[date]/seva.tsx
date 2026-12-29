// src/app/day/[date]/seva.tsx
// Fill in the seva of one day: what was done, and how long if the person wants to say it. Or say that there was none.
import { sevaKind } from '@/features/card/entries';
import { EntriesPage } from '@/features/card/entries-page';
import { LIMITS } from '@/features/card/limits';
import { MinutesPicker } from '@/features/card/minutes-picker';
import type { Seva } from '@/features/card/types';
import { saveCard, useCard } from '@/features/card/use-card';
import { type CardDay, withCardDate } from '@/features/card/with-card-date';
import { TextField } from '@/ui/text-field';

function SevaScreen({ date, today }: CardDay) {
  const { seva, noSeva } = useCard(date);

  return (
    <EntriesPage<Seva, Seva>
      date={date}
      today={today}
      name="seva"
      title="Seva"
      kind={sevaKind}
      saveLabel="Save seva"
      addSecondLabel="Add a second seva"
      addMoreLabel="Add another seva"
      removeLabel="Remove this seva"
      stored={seva}
      none={{ label: date === today ? 'No seva today' : 'No seva that day', stored: noSeva, question: 'The seva you filled in for this day will be removed when you save.', keepLabel: 'Keep my seva' }}
      onSave={(entries, isNone) => saveCard(date, { seva: entries, noSeva: isNone })}>
      {({ minutes, description }, change, problemOf) => (
        <>
          <TextField label="What seva did you do?" max={LIMITS.seva} problem={problemOf('description')} placeholder="Kitchen, book distribution, cleaning" value={description} onChangeText={(text) => change({ description: text })} />
          <MinutesPicker title="Time (optional)" problem={problemOf('minutes')} value={minutes} choices={[30, 60, 90, 120]} onChange={(value) => change({ minutes: value })} />
        </>
      )}
    </EntriesPage>
  );
}

export default withCardDate(SevaScreen);
