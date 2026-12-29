// src/features/card/entries-page.tsx
// Shared screen for reading, lecture hearing and seva, which can each have several entries on one day.
// One entry is open for filling in, the others are short rows. Nothing counts as filled in until Save is touched.
import { type ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { longDate } from '@/lib/dates';
import { AppButton } from '@/ui/app-button';
import { AppWindow } from '@/ui/app-window';
import { CheckRow } from '@/ui/choice-list';
import { EditPage } from '@/ui/edit-page';
import { ListRow } from '@/ui/list-row';
import { SIDE, space } from '@/ui/theme';

import { entriesToStore, type EntryKind, filledEntries, findProblem } from './entries';
import { type Field, LIMITS, type Problem, TOO_MANY } from './limits';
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
  // A yes or no at the top for "there was none that day". While it is chosen the form is hidden, but what was typed stays until Save.
  none?: { label: string; stored: boolean; question: string; keepLabel: string };
  onSave: (entries: Entry[], isNone: boolean) => string | null;
  // problemOf gives the message for a field that something is wrong with.
  children: (entry: Filling, change: (part: Partial<Filling>) => void, problemOf: (field: Field) => string | null) => ReactNode;
};

export function EntriesPage<Filling extends object, Entry extends Filling>(props: Props<Filling, Entry>) {
  const { date, today, name, title, saveLabel, kind, stored, none } = props;
  const [problem, setProblem] = useState<Problem | null>(null);
  const [asking, setAsking] = useState(false);
  const start: { entries: Filling[]; open: number; isNone?: boolean } = { entries: stored.length > 0 ? stored : [kind.blank], open: 0, isNone: none?.stored ?? false };
  const { value, setValue, edit } = useDraft(
    { path: `/day/${date}/${name}`, title, date },
    start,
    (now) => JSON.stringify([now.isNone ?? false, entriesToStore(kind, now)]),
  );
  const { entries, open, isNone = false } = value;

  function show(index: number, wrong: Problem | null = null) {
    setValue((now) => ({ ...now, open: index }));
    setProblem(wrong);
  }

  function change(part: Partial<Filling>) {
    setValue((now) => ({ ...now, entries: now.entries.map((entry, index) => (index === now.open ? { ...entry, ...part } : entry)) }));
    setProblem(null);
  }

  const problemOf = (field: Field) => (problem?.fields.includes(field) ? problem.message : null);

  function setNone(chosen: boolean) {
    setValue((now) => ({ ...now, isNone: chosen }));
    setProblem(null);
    setAsking(false);
  }

  function touchNone() {
    // Saving it removes what is filled in, so it asks first.
    if (!isNone && filledEntries(kind, entries).length > 0) setAsking(true);
    else setNone(!isNone);
  }

  function add() {
    const wrong = entries.length >= LIMITS.entries ? { message: TOO_MANY, fields: [] } : kind.check(kind.tidy(entries[open]));
    setProblem(wrong);
    if (!wrong) setValue({ entries: [...entries, kind.blank], open: entries.length });
  }

  function remove() {
    const rest = entries.filter((_, index) => index !== open);
    setValue({ entries: rest.length > 0 ? rest : [kind.blank], open: Math.max(0, open - 1) });
    setProblem(null);
  }

  function save(): boolean {
    const filled = entriesToStore(kind, value);
    // Saving a blank screen on a day that has nothing is most likely a slip, so it says what is missing.
    if (!isNone && !edit.changed && filled.length === 0) {
      const missing = kind.check(kind.blank);
      show(open, missing && none ? { ...missing, message: `${missing.message} Or choose “${none.label}”.` } : missing);
      return false;
    }
    const wrong = isNone ? null : findProblem(kind, entries);
    if (wrong) {
      show(wrong.index, wrong.problem);
      return false;
    }
    // Every entry passed its check, so none of them misses a time any more.
    const message = props.onSave(filled as Entry[], isNone);
    setProblem(message === null ? null : { message, fields: [] });
    return message === null;
  }

  return (
    <EditPage title={title} subtitle={longDate(date, today)} saveLabel={saveLabel} problem={problem?.message ?? null} edit={edit} onSave={save}>
      {none && <CheckRow label={none.label} chosen={isNone} onPress={touchNone} />}
      {!isNone && entries.map((entry, index) =>
        index === open ? (
          // A new form when the card was changed elsewhere, so a window that is still open cannot write into another entry.
          <View key={`${index} ${edit.startedFrom}`} style={styles.form}>
            {props.children(entry, change, problemOf)}
          </View>
        ) : (
          <View key={index} style={styles.row}>
            <ListRow title={kind.say(kind.tidy(entry)) ?? 'Not filled yet'} text="Touch to change" onPress={() => show(index)} />
          </View>
        ),
      )}
      {!isNone && (
        <View style={styles.actions}>
          <AppButton icon="plus" label={entries.length === 1 ? props.addSecondLabel : props.addMoreLabel} onPress={add} />
          {(entries.length > 1 || !kind.isBlank(kind.tidy(entries[open]))) && <AppButton icon="delete-outline" look="quiet" label={props.removeLabel} onPress={remove} />}
        </View>
      )}
      {none && asking && (
        <AppWindow
          title={`${none.label}?`}
          onClose={() => setAsking(false)}
          actions={[
            { label: none.keepLabel, onPress: () => setAsking(false) },
            { label: none.label, onPress: () => setNone(true) },
          ]}>
          <Text variant="bodyLarge">{none.question}</Text>
        </AppWindow>
      )}
    </EditPage>
  );
}

const styles = StyleSheet.create({
  form: { gap: space.group },
  // The row has side space of its own, so the page's side space is taken back.
  row: { marginHorizontal: -SIDE, marginVertical: -space.s },
  actions: { alignItems: 'flex-start', marginLeft: -space.m },
});
