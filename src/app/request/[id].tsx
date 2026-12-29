// src/app/request/[id].tsx
// Somebody asks me for a link. The page says who it is and what a yes means, and both answers work at once.
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { people } from '@/features/account/account';
import { ROLES } from '@/features/account/role-cards';
import { MissingLink, useLink } from '@/features/people/link-page';
import { PersonTop } from '@/features/people/person-top';
import { Points } from '@/features/people/points';
import { ProblemText } from '@/features/people/problem-text';
import { between, whyNotAccept } from '@/features/people/rules';
import type { Link } from '@/features/people/types';
import { useAction } from '@/features/people/use-action';
import { useMe, usePeople, useSortedLinks } from '@/features/people/use-people';
import { guideOf, sayAnswerProblem, sayRequestOf } from '@/features/people/words';
import { AppButton } from '@/ui/app-button';
import { Page } from '@/ui/page';
import { openScreen, openTab } from '@/ui/tap-guard';
import { space } from '@/ui/theme';

const waitsForMe = ({ status, iAsked }: Link) => status === 'pending' && !iAsked;

export default function RequestScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { busy, reason, run } = useAction();
  const [accepting, setAccepting] = useState(false);
  const link = useLink(id, waitsForMe, busy);
  const { people: known, links } = usePeople();
  const { counsellor, waiting } = useSortedLinks();
  const me = useMe();
  // While the answer is on its way the page stays as it was touched.
  const [reasonBefore, setReasonBefore] = useState<ReturnType<typeof whyNotAccept>>(null);
  const asker = link?.person.id;

  useEffect(() => {
    if (asker) void people?.loadPerson(asker);
  }, [asker]);

  if (!link) return <MissingLink title="Request" gone="This request is no longer open." back={{ label: 'Back to People', tab: '/people' }} />;

  const { person, kind, iAmDevotee } = link;
  const profile = known[person.id];
  const isLinked = between(links ?? [], person.id).some(({ status }) => status === 'active');
  const isHidden = profile?.role === null && !isLinked;
  const obstacle = busy ? reasonBefore : whyNotAccept(link, me);
  const wishes = iAmDevotee && kind === 'counsellor' ? waiting.filter((other) => other.iAmDevotee && other.kind === 'counsellor') : [];

  function answer(accept: boolean) {
    setAccepting(accept);
    setReasonBefore(obstacle);
    void run(() => people?.answer(id, accept), () => openTab(accept && !iAmDevotee ? '/devotees' : '/people'));
  }

  return (
    <Page title="Request">
      <PersonTop person={person} lines={[profile?.role ? ROLES[profile.role].name : null, person.templeOrCity]} />
      <Text variant="titleLarge">{sayRequestOf(link)}</Text>
      {isHidden && <Text variant="bodyLarge">Their profile is hidden, so you see only the name. Ask them if this request is really from them.</Text>}
      {obstacle === null && (
        <>
          <Points title={iAmDevotee ? 'If you accept, they can:' : 'If you accept, you can:'} side={iAmDevotee ? 'guide' : 'devotee'} />
          {wishes.map((wish) => (
            <Text key={wish.id} variant="bodyLarge">{`Your request to ${wish.person.name} to be your counsellor will be cancelled.`}</Text>
          ))}
          <Text variant="bodyLarge">{iAmDevotee ? 'Accept only a person you know. You can end this any time in People.' : 'Both of you can end this any time.'}</Text>
        </>
      )}
      {obstacle === 'role' && <Text variant="bodyLarge">{`You cannot accept this now, because your role is ${ROLES[me.role].name}. To be a ${kind}, first change your role.`}</Text>}
      {obstacle === 'counsellor' && (
        <Text variant="bodyLarge">{`You already have a counsellor, ${counsellor?.person.name}. If you want to change, decline this request. Then ask ${person.name} yourself in Settings, Change my counsellor.`}</Text>
      )}
      <View style={styles.answers}>
        <ProblemText text={reason && !(reason === 'roleNotAllowed' || reason === 'counsellorPlaceTaken') ? sayAnswerProblem(reason) : null} />
        {obstacle === null && <AppButton look="filled" label={iAmDevotee ? `Accept as ${guideOf(kind).toLowerCase()}` : 'Accept as devotee'} busy={busy && accepting} onPress={() => !busy && answer(true)} />}
        {obstacle === 'role' && <AppButton look="filled" label="Change my role" onPress={() => openScreen('/role')} />}
        <AppButton look="outlined" label="Decline" busy={busy && !accepting} onPress={() => !busy && answer(false)} />
        <Text variant="bodyMedium">If you decline, they see that you did not accept.</Text>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({ answers: { gap: space.m } });
