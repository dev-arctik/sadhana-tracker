// src/app/(tabs)/people.tsx
// People tab: the way to the search, requests that wait, quiet lines about what has ended, and my counsellor and mentors.
import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { people } from '@/features/account/account';
import { ClosedLine } from '@/features/people/closed-line';
import { TroubleState } from '@/features/people/link-page';
import { PersonRow } from '@/features/people/person-row';
import { ProblemText } from '@/features/people/problem-text';
import { SearchField } from '@/features/people/search-field';
import type { Link } from '@/features/people/types';
import { useAction } from '@/features/people/use-action';
import { useFreshLinks, usePeople, useSortedLinks } from '@/features/people/use-people';
import { NO_INTERNET, sayAnswerProblem, sayRequest, sayTrouble } from '@/features/people/words';
import { needsServer } from '@/features/update/must-update';
import { EmptyState } from '@/ui/empty-state';
import { Loading } from '@/ui/loading';
import { Notice } from '@/ui/notice';
import { Screen } from '@/ui/screen';
import { openScreen } from '@/ui/tap-guard';
import { SIDE } from '@/ui/theme';

const EMPTY = { icon: 'account-group', title: 'Your guides go here', text: 'Find your mentors and counsellor, and share your sadhana with them.' };

const retry = () => void people?.load();

function Group({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <View>
      <Text variant="titleMedium" accessibilityRole="header" style={styles.side}>{title}</Text>
      {children}
    </View>
  );
}

function MyRequest({ link }: { link: Link }) {
  const { busy, reason, run } = useAction();
  const { person, id } = link;

  return (
    <View>
      <PersonRow person={person} lines={[sayRequest(link)]} button={{ label: 'Cancel', spokenLabel: `Cancel the request to ${person.name}`, busy, onPress: () => run(() => people!.end(id)) }} />
      {reason && (
        <View style={styles.side}>
          <ProblemText text={sayAnswerProblem(reason)} />
        </View>
      )}
    </View>
  );
}

function Guide({ link: { id, person } }: { link: Link }) {
  return <PersonRow person={person} lines={['Sees every day']} onPress={() => openScreen({ pathname: '/guide/[id]', params: { id } })} />;
}

function Content() {
  const { links, trouble, busy } = usePeople();
  const { toAnswer, waiting, closed, counsellor, mentors } = useSortedLinks();

  if (!people) return <EmptyState {...EMPTY} />;
  if (!links) return trouble ? <TroubleState trouble={trouble} text={NO_INTERNET.guides} busy={busy} onRetry={retry} /> : <Loading label="Loading your people" />;

  const isEmpty = toAnswer.length + waiting.length + closed.length + mentors.length === 0 && !counsellor;
  return (
    <>
      {trouble && <Notice text={trouble === 'offline' ? NO_INTERNET.old : sayTrouble(trouble)} action={{ label: 'Try again', onPress: retry }} />}
      {isEmpty && <EmptyState {...EMPTY} action={{ label: 'Find a guide', onPress: () => openScreen('/search') }} />}
      {toAnswer.length + waiting.length > 0 && (
        <Group title="Waiting for an answer">
          {toAnswer.map((link) => (
            <PersonRow key={link.id} person={link.person} lines={[sayRequest(link)]} button={{ label: 'Answer', spokenLabel: `Answer ${link.person.name}`, onPress: () => openScreen({ pathname: '/request/[id]', params: { id: link.id } }) }} />
          ))}
          {waiting.map((link) => (
            <MyRequest key={link.id} link={link} />
          ))}
        </Group>
      )}
      {closed.map((link) => (
        <ClosedLine key={link.id} link={link} links={links} />
      ))}
      {counsellor && (
        <Group title="My counsellor">
          <Guide link={counsellor} />
        </Group>
      )}
      {mentors.length > 0 && (
        <Group title="My mentors">
          {mentors.map((link) => (
            <Guide key={link.id} link={link} />
          ))}
        </Group>
      )}
    </>
  );
}

function PeopleScreen() {
  useFreshLinks();

  return (
    <Screen title="People" fullWidth>
      {people && <SearchField />}
      <Content />
    </Screen>
  );
}

export default needsServer(PeopleScreen);

const styles = StyleSheet.create({ side: { paddingHorizontal: SIDE } });
