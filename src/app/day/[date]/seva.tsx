// src/app/day/[date]/seva.tsx
// Fill in the seva of one day: what was done, and how long if the person wants to say it.
import { sevaKind } from '@/features/card/entries';
import { EntriesPage } from '@/features/card/entries-page';
import { MinutesPicker } from '@/features/card/minutes-picker';
import type { Seva } from '@/features/card/types';
import { saveCard, useCard } from '@/features/card/use-card';
import { type CardDay, withCardDate } from '@/features/card/with-card-date';
import { TextField } from '@/ui/text-field';

function SevaScreen({ date, today }: CardDay) {
  const { seva } = useCard(date);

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
      onSave={(entries) => saveCard(date, { seva: entries })}>
      {({ minutes, description }, change) => (
        <>
          <MinutesPicker value={minutes} choices={[30, 60, 90, 120]} onChange={(value) => change({ minutes: value })} />
          <TextField label="What seva did you do?" placeholder="Kitchen, book distribution, cleaning" value={description} onChangeText={(text) => change({ description: text })} />
        </>
      )}
    </EntriesPage>
  );
}

export default withCardDate(SevaScreen);
