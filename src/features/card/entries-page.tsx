// src/features/card/entries-page.tsx
// Shared screen for reading, lecture hearing and seva, which can each have several entries on one day.
// One entry is open for filling in, the others are short rows. Nothing counts as filled in until Save is touched.
import { type ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { longDate } from '@/lib/dates';
import { AppButton } from '@/ui/app-button';
import { EditPage } from '@/ui/edit-page';
import { ListRow } from '@/ui/list-row';

import { type EntryKind, filledEntries, findProblem } from './entries';
import { LIMITS, TOO_MANY } from './limits';
import { useDraft } from './use-draft';
import type { CardDay } from './with-card-date';

type Props<Filling, Entry extends Filling> = CardDay & {
  // The last part of the screen's address, such as "reading".
  name: string;
  title: string;
  saveLabel: string;
  addSecondLabel: string;
  addMoreLabel: string;
  removeLabel: string;
  kind: EntryKind<Filling>;
  stored: Entry[];
  onSave: (entries: Entry[]) => string | null;
  children: (entry: Filling, change: (part: Partial<Filling>) => void) => ReactNode;
};

export function EntriesPage<Filling extends object, Entry extends Filling>(props: Props<Filling, Entry>) {
  const { date, today, name, title, saveLabel, kind, stored } = props;
  const [problem, setProblem] = useState<string | null>(null);
  const start: { entries: Filling[]; open: number } = { entries: stored.length > 0 ? stored : [kind.blank], open: 0 };
  const { value, setValue, edit } = useDraft({ path: `/day/${date}/${name}`, title, date }, start, ({ entries }) => JSON.stringify(filledEntries(kind, entries)) !== JSON.stringify(stored));
  const { entries, open } = value;

  function show(index: number, message: string | null = null) {
    setValue((now) => ({ ...now, open: index }));
    setProblem(message);
  }

  function change(part: Partial<Filling>) {
    setValue((now) => ({ ...now, entries: now.entries.map((entry, index) => (index === now.open ? { ...entry, ...part } : entry)) }));
    setProblem(null);
  }

  function add() {
    const message = entries.length >= LIMITS.entries ? TOO_MANY : kind.check(kind.tidy(entries[open]));
    setProblem(message);
    if (!message) setValue({ entries: [...entries, kind.blank], open: entries.length });
  }

  function remove() {
    const rest = entries.filter((_, index) => index !== open);
    setValue({ entries: rest.length > 0 ? rest : [kind.blank], open: Math.max(0, open - 1) });
    setProblem(null);
  }

  function save(): boolean {
    const filled = filledEntries(kind, entries);
    // Saving a blank screen on a day that has nothing is most likely a slip, so it says what is missing.
    if (filled.length === 0 && stored.length === 0) {
      show(open, kind.check(kind.blank));
      return false;
    }
    const wrong = findProblem(kind, entries);
    if (wrong) {
      show(wrong.index, wrong.message);
      return false;
    }
    // Every entry passed its check, so none of them misses a time any more.
    const message = props.onSave(filled as Entry[]);
    setProblem(message);
    return message === null;
  }

  return (
    <EditPage title={title} subtitle={longDate(date, today)} saveLabel={saveLabel} problem={problem} edit={edit} onSave={save}>
      {entries.map((entry, index) =>
        index === open ? (
          <View key={index} style={styles.form}>
            {props.children(entry, change)}
          </View>
        ) : (
          <View key={index} style={styles.row}>
            <ListRow title={kind.say(kind.tidy(entry)) ?? 'Not filled yet'} text="Touch to change" onPress={() => show(index)} />
          </View>
        ),
      )}
      <View style={styles.actions}>
        <AppButton icon="plus" label={entries.length === 1 ? props.addSecondLabel : props.addMoreLabel} onPress={add} />
        {(entries.length > 1 || !kind.isBlank(kind.tidy(entries[open]))) && <AppButton icon="delete-outline" look="quiet" label={props.removeLabel} onPress={remove} />}
      </View>
    </EditPage>
  );
}

const styles = StyleSheet.create({
  form: { gap: 28 },
  // The row has side space of its own, so the page's side space is taken back.
  row: { marginHorizontal: -24, marginVertical: -10 },
  actions: { alignItems: 'flex-start', marginLeft: -12 },
});
