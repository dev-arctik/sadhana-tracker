// src/app/shared/[id].tsx
// One part of the last 7 days that somebody shows to others, such as their reading, day by day with the newest first.
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { people } from '@/features/account/account';
import { CardLines, linesOf } from '@/features/card/card-lines';
import { type ItemName, ITEMS } from '@/features/card/items';
import { TroubleState } from '@/features/people/link-page';
import type { Trouble } from '@/features/people/problems';
import { usePeople } from '@/features/people/use-people';
import { NO_INTERNET } from '@/features/people/words';
import { longDate } from '@/lib/dates';
import { useIs24Hour } from '@/lib/use-24-hour';
import { useToday } from '@/lib/use-today';
import { EmptyState } from '@/ui/empty-state';
import { Loading } from '@/ui/loading';
import { Page } from '@/ui/page';
import { space } from '@/ui/theme';

export default function SharedScreen() {
  const { id, item } = useLocalSearchParams<{ id: string; item: ItemName }>();
  const today = useToday();
  const is24 = useIs24Hour();
  const person = usePeople().people[id];
  const [trouble, setTrouble] = useState<Trouble | null>(null);
  const [turn, setTurn] = useState(0);

  // The person may have taken the tick away since their page was opened.
  useEffect(() => {
    void people?.loadPerson(id).then(setTrouble);
  }, [id, turn]);

  if (person === undefined) {
    const again = () => {
      setTrouble(null);
      setTurn(turn + 1);
    };
    return <Page title={ITEMS[item].title}>{trouble ? <TroubleState trouble={trouble} text={NO_INTERNET.find} onRetry={again} /> : <Loading label="Loading their days" />}</Page>;
  }

  const days = (person?.shared?.days ?? []).map((day) => ({ date: day.date, lines: linesOf(item, day, is24) })).filter(({ lines }) => lines.length > 0);
  return (
    <Page title={ITEMS[item].title} subtitle={person?.name}>
      {days.length === 0 && <EmptyState icon={ITEMS[item].icon} text="There is nothing to see here now." />}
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
