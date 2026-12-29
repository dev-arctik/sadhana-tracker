// src/app/day/[date]/seva.tsx
// Fill in the seva of one day: what was done, and how long if the person wants to say it.
import { EntriesPage } from '@/features/card/entries-page';
import { checkSeva } from '@/features/card/limits';
import { MinutesPicker } from '@/features/card/minutes-picker';
import { saySeva } from '@/features/card/summary';
import type { Seva } from '@/features/card/types';
import { saveCard, useCard } from '@/features/card/use-card';
import { type CardDay, withCardDate } from '@/features/card/with-card-date';
import { TextField } from '@/ui/text-field';

const BLANK: Seva = { description: '', minutes: null };

function SevaScreen({ date, today }: CardDay) {
  const { seva } = useCard(date);

  return (
    <EntriesPage<Seva, Seva>
      date={date}
      today={today}
      title="Seva"
      saveLabel="Save seva"
      addSecondLabel="Add a second seva"
      addMoreLabel="Add another seva"
      removeLabel="Remove this seva"
      stored={seva}
      blank={BLANK}
      isBlank={({ minutes, description }) => minutes === null && !description}
      tidy={({ minutes, description }) => ({ description: description.trim(), minutes })}
      check={checkSeva}
      say={(draft) => saySeva([draft])}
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
