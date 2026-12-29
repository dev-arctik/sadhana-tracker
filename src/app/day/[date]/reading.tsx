// src/app/day/[date]/reading.tsx
// Fill in the reading of one day: how long and which book.
import { StyleSheet, View } from 'react-native';
import { RadioButton, Text } from 'react-native-paper';

import { EntriesPage } from '@/features/card/entries-page';
import { checkReading } from '@/features/card/limits';
import { MinutesPicker } from '@/features/card/minutes-picker';
import { sayReading } from '@/features/card/summary';
import type { Draft, Reading } from '@/features/card/types';
import { saveCard, useCard } from '@/features/card/use-card';
import { type CardDay, withCardDate } from '@/features/card/with-card-date';
import { TextField } from '@/ui/text-field';

const BOOKS = ['Bhagavad-gītā As It Is', 'Śrīmad-Bhāgavatam', 'Caitanya-caritāmṛta', 'The Nectar of Devotion'];
const BLANK: Draft<Reading> = { minutes: null, book: null };

function BookChoice({ book, onChange }: { book: string | null; onChange: (book: string | null) => void }) {
  // An empty text means "Another book" was chosen and its name is still to be written.
  const isOther = book !== null && !BOOKS.includes(book);
  const row = (label: string, chosen: boolean, value: string) => (
    <RadioButton.Item
      key={label}
      mode="android"
      position="leading"
      label={label}
      value={label}
      status={chosen ? 'checked' : 'unchecked'}
      // The book is optional, so touching the chosen one again clears it.
      onPress={() => onChange(chosen ? null : value)}
      style={styles.book}
      labelStyle={styles.bookName}
    />
  );

  return (
    <View style={styles.books}>
      <Text accessibilityRole="header" style={styles.question}>
        Which book?
      </Text>
      <View>
        {BOOKS.map((name) => row(name, book === name, name))}
        {row('Another book', isOther, '')}
      </View>
      {isOther && <TextField label="Name of the book" value={book} onChangeText={onChange} autoFocus={book === ''} />}
    </View>
  );
}

function ReadingScreen({ date, today }: CardDay) {
  const { reading } = useCard(date);

  return (
    <EntriesPage<Draft<Reading>, Reading>
      date={date}
      today={today}
      title="Reading"
      saveLabel="Save reading"
      addSecondLabel="Add a second book"
      addMoreLabel="Add another book"
      removeLabel="Remove this book"
      stored={reading}
      blank={BLANK}
      isBlank={({ minutes, book }) => minutes === null && !book}
      tidy={({ minutes, book }) => ({ minutes, book: book === null ? null : book.trim() })}
      check={checkReading}
      say={(draft) => sayReading([draft])}
      onSave={(entries) => saveCard(date, { reading: entries })}>
      {({ minutes, book }, change) => (
        <>
          <MinutesPicker value={minutes} choices={[15, 30, 45, 60]} onChange={(value) => change({ minutes: value })} />
          <BookChoice book={book} onChange={(value) => change({ book: value })} />
        </>
      )}
    </EntriesPage>
  );
}

export default withCardDate(ReadingScreen);

const styles = StyleSheet.create({
  books: { gap: 4 },
  question: { fontSize: 18, lineHeight: 24, fontWeight: '600' },
  book: { minHeight: 48, paddingVertical: 0, paddingHorizontal: 0, marginLeft: -8 },
  bookName: { fontSize: 16, lineHeight: 22, textAlign: 'left', marginLeft: 8 },
});
