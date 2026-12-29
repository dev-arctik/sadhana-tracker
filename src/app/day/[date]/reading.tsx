// src/app/day/[date]/reading.tsx
// Fill in the reading of one day: how long and which book.
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { type ReadingDraft, readingKind } from '@/features/card/entries';
import { EntriesPage } from '@/features/card/entries-page';
import { LIMITS } from '@/features/card/limits';
import { MinutesPicker } from '@/features/card/minutes-picker';
import type { Reading } from '@/features/card/types';
import { saveCard, useCard } from '@/features/card/use-card';
import { type CardDay, withCardDate } from '@/features/card/with-card-date';
import { ChoiceList } from '@/ui/choice-list';
import { TextField } from '@/ui/text-field';

const BOOKS = ['Bhagavad-gītā As It Is', 'Śrīmad-Bhāgavatam', 'Caitanya-caritāmṛta', 'The Nectar of Devotion'];

type BookProps = Pick<ReadingDraft, 'book' | 'ownBook'> & { problem: string | null; onChange: (choice: Pick<ReadingDraft, 'book' | 'ownBook'>) => void };

function BookChoice({ book, ownBook = book !== null && !BOOKS.includes(book), problem, onChange }: BookProps) {
  // The book is optional, so touching the chosen one again clears it.
  const row = (label: string, chosen: boolean, choice: Pick<ReadingDraft, 'book' | 'ownBook'>) => ({ label, chosen, onPress: () => onChange(chosen ? { book: null, ownBook: false } : choice) });

  return (
    <View style={styles.books}>
      <Text accessibilityRole="header" style={styles.question}>
        Which book?
      </Text>
      <ChoiceList choices={[...BOOKS.map((name) => row(name, !ownBook && book === name, { book: name, ownBook: false })), row('Another book', ownBook, { book: '', ownBook: true })]} />
      {ownBook && <TextField label="Name of the book" max={LIMITS.book} problem={problem} value={book ?? ''} onChangeText={(name) => onChange({ book: name, ownBook: true })} autoFocus={book === ''} />}
    </View>
  );
}

function ReadingScreen({ date, today }: CardDay) {
  const { reading } = useCard(date);

  return (
    <EntriesPage<ReadingDraft, Reading>
      date={date}
      today={today}
      name="reading"
      title="Reading"
      kind={readingKind}
      saveLabel="Save reading"
      addSecondLabel="Add a second book"
      addMoreLabel="Add another book"
      removeLabel="Remove this book"
      stored={reading}
      onSave={(entries) => saveCard(date, { reading: entries })}>
      {({ minutes, book, ownBook }, change, problemOf) => (
        <>
          <MinutesPicker title="How long?" problem={problemOf('minutes')} value={minutes} choices={[15, 30, 45, 60]} onChange={(value) => change({ minutes: value })} />
          <BookChoice problem={problemOf('book')} book={book} ownBook={ownBook} onChange={change} />
        </>
      )}
    </EntriesPage>
  );
}

export default withCardDate(ReadingScreen);

const styles = StyleSheet.create({
  books: { gap: 4 },
  question: { fontSize: 18, lineHeight: 24, fontWeight: '600' },
});
