// src/features/card/entries-page.tsx
// Shared screen for reading, lecture hearing and seva, which can each have several entries on one day.
// One entry is open for filling in, the others are short rows. Nothing is stored until Save is touched.
import { type ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, useTheme } from 'react-native-paper';

import { longDate } from '@/lib/dates';
import { EditPage } from '@/ui/edit-page';
import { ListRow } from '@/ui/list-row';

import { LIMITS, TOO_MANY } from './limits';
import type { CardDay } from './with-card-date';

type Props<Draft, Entry extends Draft> = CardDay & {
  title: string;
  saveLabel: string;
  addSecondLabel: string;
  addMoreLabel: string;
  removeLabel: string;
  stored: Entry[];
  blank: Draft;
  isBlank: (draft: Draft) => boolean;
  // Removes spaces around texts and turns an empty text into "not filled in".
  tidy: (draft: Draft) => Draft;
  check: (draft: Draft) => string | null;
  say: (draft: Draft) => string | null;
  onSave: (entries: Entry[]) => string | null;
  children: (draft: Draft, change: (part: Partial<Draft>) => void) => ReactNode;
};

export function EntriesPage<Draft extends object, Entry extends Draft>(props: Props<Draft, Entry>) {
  const { colors } = useTheme();
  const { date, today, stored, blank, isBlank, tidy, check, say } = props;
  const [drafts, setDrafts] = useState<Draft[]>(stored.length > 0 ? stored : [blank]);
  const [open, setOpen] = useState(0);
  const [problem, setProblem] = useState<string | null>(null);

  const filled = drafts.map(tidy).filter((draft) => !isBlank(draft));
  const changed = JSON.stringify(filled) !== JSON.stringify(stored);

  function show(index: number, message: string | null = null) {
    setOpen(index);
    setProblem(message);
  }

  function change(part: Partial<Draft>) {
    setDrafts(drafts.map((draft, index) => (index === open ? { ...draft, ...part } : draft)));
    setProblem(null);
  }

  function add() {
    const message = drafts.length >= LIMITS.entries ? TOO_MANY : check(tidy(drafts[open]));
    if (message) return setProblem(message);
    setDrafts([...drafts, blank]);
    show(drafts.length);
  }

  function remove() {
    const rest = drafts.filter((_, index) => index !== open);
    setDrafts(rest.length > 0 ? rest : [blank]);
    show(Math.max(0, open - 1));
  }

  function save(): boolean {
    // Saving a blank screen on a day that has nothing is most likely a slip, so it says what is missing.
    if (filled.length === 0 && stored.length === 0) {
      show(open, check(blank));
      return false;
    }
    const wrong = drafts.findIndex((draft) => !isBlank(tidy(draft)) && check(tidy(draft)) !== null);
    if (wrong !== -1) {
      show(wrong, check(tidy(drafts[wrong])));
      return false;
    }
    // Every entry passed its check, so none of them misses a time any more.
    const message = props.onSave(filled as Entry[]);
    setProblem(message);
    return message === null;
  }

  return (
    <EditPage title={props.title} subtitle={longDate(date, today)} saveLabel={props.saveLabel} changed={changed} problem={problem} onSave={save}>
      {drafts.map((draft, index) =>
        index === open ? (
          <View key={index} style={styles.form}>
            {props.children(draft, change)}
          </View>
        ) : (
          <View key={index} style={styles.row}>
            <ListRow title={say(tidy(draft)) ?? 'Not filled yet'} text="Touch to change" onPress={() => show(index)} />
          </View>
        ),
      )}
      <View style={styles.actions}>
        <Button icon="plus" onPress={add} labelStyle={styles.label}>
          {drafts.length === 1 ? props.addSecondLabel : props.addMoreLabel}
        </Button>
        {(drafts.length > 1 || !isBlank(tidy(drafts[open]))) && (
          <Button icon="delete-outline" textColor={colors.onSurfaceVariant} onPress={remove} labelStyle={styles.label}>
            {props.removeLabel}
          </Button>
        )}
      </View>
    </EditPage>
  );
}

const styles = StyleSheet.create({
  form: { gap: 28 },
  // The row has side space of its own, so the page's side space is taken back.
  row: { marginHorizontal: -24, marginVertical: -10 },
  actions: { alignItems: 'flex-start', marginLeft: -12 },
  label: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
});
