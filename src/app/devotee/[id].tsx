// src/app/devotee/[id].tsx
// The page of a devotee I guide: seven days in a table, everything of the day that is chosen in it, and our comments on that day. The cards can only be read.
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { others } from '@/features/account/account';
import { isFilled } from '@/features/card/summary';
import { GuideComments } from '@/features/comments/guide-comments';
import { newestReply } from '@/features/comments/rules';
import { useUnsent } from '@/features/comments/unsent';
import { useComments } from '@/features/comments/use-comments';
import { DayCard } from '@/features/devotees/day-card';
import { firstDay, noCard, weekEndOf, weekOf } from '@/features/devotees/rules';
import { useDevotees } from '@/features/devotees/use-devotees';
import { ENDED, OLD_DAYS, sayNoDays } from '@/features/devotees/words';
import { END_LINK, EndLinkWindow } from '@/features/people/end-link';
import { MissingLink, TroubleState, useLink } from '@/features/people/link-page';
import { OpenRequests } from '@/features/people/open-requests';
import type { Link } from '@/features/people/types';
import { type Action, useAction } from '@/features/people/use-action';
import { useFresh } from '@/features/people/use-fresh';
import { useSortedLinks } from '@/features/people/use-people';
import { sayTrouble } from '@/features/people/words';
import { DayColumn, WeekTable } from '@/features/progress/week-table';
import { addDays, dayRange } from '@/lib/dates';
import { useToday } from '@/lib/use-today';
import { Loading } from '@/ui/loading';
import { MoreMenu } from '@/ui/more-menu';
import { Note } from '@/ui/note';
import { Page } from '@/ui/page';
import { PeriodRow, type Step } from '@/ui/period-row';
import { openTab } from '@/ui/tap-guard';
import { SIDE, space } from '@/ui/theme';

const isMyDevotee = ({ status, iAmDevotee }: Link) => status === 'active' && !iAmDevotee;
const loadDevotees = async () => (others ? others.loadDevotees() : null);

// It opens only when it is known what is new, because that decides which day comes first.
function DevoteePage({ link, ending }: { link: Link; ending: Action }) {
  const { colors } = useTheme();
  const { person } = link;
  const myToday = useToday();
  const { list, weeks } = useDevotees();
  const { news } = useComments();
  // The devotee can live where it is another day already.
  const today = list?.find(({ id }) => id === person.id)?.today ?? myToday;

  const [chosen, setChosen] = useState(() => newestReply(news ?? [], person.id));
  // The last day of the table. Null follows today, also past 2 am.
  const [past, setPast] = useState(() => {
    const last = chosen ? weekEndOf(chosen, today) : today;
    return last < today ? last : null;
  });
  const end = past ?? today;
  const days = weekOf(end);
  const from = addDays(end, -6);

  const load = useCallback(async () => (others ? others.loadWeek(person.id, from, end) : null), [person.id, from, end]);
  const { trouble, busy, retry } = useFresh(load);
  const cards = weeks[person.id]?.[from];
  const cardOf = (day: string) => cards?.find(({ date }) => date === day) ?? noCard(day);
  const card = cardOf(chosen && days.includes(chosen) ? chosen : firstDay(cards ?? [], end));

  const { hold, guard, question } = useUnsent();
  const [closing, setClosing] = useState<Link | null>(null);
  // A counsellor can be the mentor of the same devotee as well.
  const links = useSortedLinks().devotees.filter((other) => other.person.id === person.id);

  function move(step: Step) {
    guard(() => {
      const next = addDays(end, 7 * step);
      setPast(next < today ? next : null);
      setChosen(null);
    });
  }

  return (
    <Page
      title={person.name}
      subtitle={`You are their ${links.map(({ kind }) => kind).join(' and ') || link.kind}`}
      action={<MoreMenu items={links.map((one) => ({ label: links.length > 1 ? `${END_LINK} as ${one.kind}` : END_LINK, danger: true, onPress: () => setClosing(one) }))} />}>
      <View style={styles.week}>
        <PeriodRow title={dayRange(from, end, today)} previousLabel="Previous 7 days" nextLabel={end < today ? 'Next 7 days' : null} onMove={move} />
        {!cards && !trouble && <Loading label="Loading their days" />}
        {!cards && trouble && <TroubleState trouble={trouble} text={sayNoDays(person.name)} busy={busy} onRetry={retry} />}
        {cards && (
          <>
            {trouble && <Note text={trouble === 'offline' ? OLD_DAYS : sayTrouble(trouble)} />}
            <WeekTable sides={SIDE * 2}>
              {(sizes) => days.map((day) => <DayColumn key={day} card={cardOf(day)} today={today} sizes={sizes} isChosen={day === card.date} onPress={() => day !== card.date && guard(() => setChosen(day))} />)}
            </WeekTable>
            <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>Times are in minutes, seva in tasks. Tap a day to read all of it.</Text>
          </>
        )}
      </View>
      {cards && (
        <>
          <DayCard card={card} today={today} />
          <GuideComments key={card.date} person={person} day={card.date} isFilled={isFilled(card)} trouble={trouble} onRetry={retry} hold={hold} />
        </>
      )}
      <OpenRequests person={person.id} />
      {closing && <EndLinkWindow link={closing} action={ending} onEnded={() => openTab('/devotees')} onClose={() => setClosing(null)} />}
      {question}
    </Page>
  );
}

export default function DevoteeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const ending = useAction();
  const link = useLink(id, isMyDevotee, ending.busy);
  const { list } = useDevotees();
  const { news } = useComments();
  const { trouble, busy, retry } = useFresh(loadDevotees);

  if (!link) return <MissingLink gone={ENDED} back={{ label: 'Back to my devotees', tab: '/devotees' }} />;
  if (list && news) return <DevoteePage link={link} ending={ending} />;
  return <Page title={link.person.name}>{trouble ? <TroubleState trouble={trouble} text={sayNoDays(link.person.name)} busy={busy} onRetry={retry} /> : <Loading label="Loading their days" />}</Page>;
}

const styles = StyleSheet.create({ week: { gap: space.m } });
