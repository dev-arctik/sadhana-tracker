// src/app/shared/[id].tsx
// One part of the last 7 days that somebody shows to others, such as their reading, day by day with the newest first.
import { useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { people } from '@/features/account/account';
import { CardLines, linesOf } from '@/features/card/card-lines';
import { isItemName, type ItemName, ITEMS } from '@/features/card/items';
import { sayOldDays } from '@/features/devotees/words';
import { TroubleState } from '@/features/people/link-page';
import { useFresh } from '@/features/people/use-fresh';
import { usePeople } from '@/features/people/use-people';
import { NO_INTERNET } from '@/features/people/words';
import { longDate } from '@/lib/dates';
import { useIs24Hour } from '@/lib/use-24-hour';
import { useToday } from '@/lib/use-today';
import { EmptyState } from '@/ui/empty-state';
import { Loading } from '@/ui/loading';
import { Note } from '@/ui/note';
import { Page } from '@/ui/page';
import { space } from '@/ui/theme';

const NOTHING = 'There is nothing to see here now.';

export default function SharedScreen() {
  const { id, item } = useLocalSearchParams<{ id: string; item?: string }>();
  if (!isItemName(item)) return <Page><EmptyState icon="calendar-blank-outline" text={NOTHING} /></Page>;
  return <SharedDays id={id} item={item} />;
}

function SharedDays({ id, item }: { id: string; item: ItemName }) {
  const today = useToday();
  const is24 = useIs24Hour();
  const person = usePeople().people[id];
  // Fetched again here, because the person may have taken the tick away since their page was opened.
  const load = useCallback(async () => (people ? people.loadPerson(id) : null), [id]);
  const { trouble, busy, retry } = useFresh(load);

  if (person === undefined) {
    return <Page title={ITEMS[item].title}>{trouble ? <TroubleState trouble={trouble} text={NO_INTERNET.find} busy={busy} onRetry={retry} /> : <Loading label="Loading their days" />}</Page>;
  }

  const days = (person?.shared?.days ?? []).map((day) => ({ date: day.date, lines: linesOf(item, day, is24) })).filter(({ lines }) => lines.length > 0);
  return (
    <Page title={ITEMS[item].title} subtitle={person?.name}>
      {trouble && <Note text={sayOldDays(trouble)} />}
      {days.length === 0 && <EmptyState icon={ITEMS[item].icon} text={NOTHING} />}
      {days.map(({ date, lines }) => (
        <View key={date} style={styles.day}>
          <Text variant="titleMedium" accessibilityRole="header">{longDate(date, today)}</Text>
          <CardLines lines={lines} />
        </View>
      ))}
    </Page>
  );
}

const styles = StyleSheet.create({ day: { gap: space.xs } });
