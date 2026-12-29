// src/features/people/open-requests.tsx
// The requests that wait between me and one person, on the page of that person: cancel my own, or answer theirs.
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { people } from '@/features/account/account';
import { AppButton } from '@/ui/app-button';
import { openScreen } from '@/ui/tap-guard';
import { space } from '@/ui/theme';

import { ProblemText } from './problem-text';
import { between } from './rules';
import type { Link } from './types';
import { useAction } from './use-action';
import { usePeople } from './use-people';
import { sayAnswerProblem, sayRequestOf } from './words';

function OpenRequest({ link }: { link: Link }) {
  const { busy, reason, run } = useAction();

  return (
    <View style={styles.box}>
      <Text variant="bodyLarge">{link.iAsked ? sayRequestOf(link) : `${sayRequestOf(link)}.`}</Text>
      <ProblemText text={reason && sayAnswerProblem(reason)} />
      {link.iAsked ? (
        <AppButton look="outlined" label="Cancel request" busy={busy} onPress={() => run(() => people!.end(link.id))} />
      ) : (
        <AppButton look="filled" label="Answer" onPress={() => openScreen({ pathname: '/request/[id]', params: { id: link.id } })} />
      )}
    </View>
  );
}

export function OpenRequests({ person }: { person: string }) {
  const { links } = usePeople();
  return between(links ?? [], person)
    .filter(({ status }) => status === 'pending')
    .map((link) => <OpenRequest key={link.id} link={link} />);
}

const styles = StyleSheet.create({ box: { gap: space.m } });
