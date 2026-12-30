// src/app/person/[id].tsx
// The page of a person I am not linked with: who they are, and what I can ask them. A hidden profile looks the same in every case.
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { people } from '@/features/account/account';
import { ROLES } from '@/features/account/role-cards';
import { AskWindow } from '@/features/people/ask-window';
import { TroubleState } from '@/features/people/link-page';
import { OpenRequests } from '@/features/people/open-requests';
import type { Trouble } from '@/features/people/problems';
import { PersonTop } from '@/features/people/person-top';
import { between, waysToAsk } from '@/features/people/rules';
import type { Ask, Person } from '@/features/people/types';
import { useMe, usePeople } from '@/features/people/use-people';
import { SharedSection } from '@/features/sharing/shared-section';
import { NO_INTERNET, sayAsk, sayAskRow } from '@/features/people/words';
import { AppButton } from '@/ui/app-button';
import { AppWindow } from '@/ui/app-window';
import { EmptyState } from '@/ui/empty-state';
import { ListRow } from '@/ui/list-row';
import { Loading } from '@/ui/loading';
import { Page } from '@/ui/page';
import { openTab } from '@/ui/tap-guard';
import { space } from '@/ui/theme';

// More buttons than this would push everything else off the page, so one button leads to the choice.
const MOST_BUTTONS = 2;

function AskButtons({ person, changing, onAsk }: { person: Person; changing: boolean; onAsk: (ask: Ask) => void }) {
  const { colors } = useTheme();
  const me = useMe();
  const { asks, note } = waysToAsk(person, me, changing);
  const [choosing, setChoosing] = useState(false);

  return (
    <View style={styles.asks}>
      {asks.some(({ iAmDevotee }) => iAmDevotee) && <Text variant="bodyLarge" style={{ color: colors.onSurfaceVariant }}>You see what they can see before you send.</Text>}
      {asks.length > MOST_BUTTONS ? (
        <AppButton look="filled" label="Send a request" onPress={() => setChoosing(true)} />
      ) : (
        asks.map((one, index) => <AppButton key={sayAsk(one)} look={index === 0 ? 'filled' : 'outlined'} label={sayAsk(one)} onPress={() => onAsk(one)} />)
      )}
      {note === 'notAGuide' && <Text variant="bodyLarge">Only a mentor or counsellor can guide you in the app.</Text>}
      {note === 'notACounsellor' && <Text variant="bodyLarge">{`${person.name} is a ${person.role}. Only a counsellor can be your counsellor.`}</Text>}
      {note === 'hasCounsellor' && (
        <View>
          <Text variant="bodyLarge">You already have a counsellor. You can change that in Settings.</Text>
          <AppButton label="Open Settings" onPress={() => openTab('/settings')} style={styles.settings} />
        </View>
      )}
      {choosing && (
        <AppWindow title={`What do you want to ask ${person.name}?`} onClose={() => setChoosing(false)} actions={[{ label: 'Cancel', onPress: () => setChoosing(false) }]}>
          <View style={styles.rows}>
            {asks.map((one) => (
              <ListRow
                key={sayAskRow(one)}
                title={sayAskRow(one)}
                onPress={() => {
                  setChoosing(false);
                  onAsk(one);
                }}
              />
            ))}
          </View>
        </AppWindow>
      )}
    </View>
  );
}

export default function PersonScreen() {
  const { id, change } = useLocalSearchParams<{ id: string; change?: string }>();
  const { links, people: known, trouble: linkTrouble } = usePeople();
  const [personTrouble, setTrouble] = useState<Trouble | null>(null);
  const [turn, setTurn] = useState(0);
  // It belongs to the page and not to the buttons: they go as soon as the request is there, and the window still has to lead back to People.
  const [ask, setAsk] = useState<Ask | null>(null);
  const person = known[id];

  useEffect(() => {
    void people?.loadPerson(id).then(setTrouble);
  }, [id, turn]);

  // The search also works when the links could not be fetched, and without them this page cannot know what to offer.
  useEffect(() => {
    if (!people?.getState().links) void people?.load();
  }, []);

  const open = between(links ?? [], id);
  const guide = open.find(({ status, iAmDevotee }) => status === 'active' && iAmDevotee);
  const devotee = open.find(({ status, iAmDevotee }) => status === 'active' && !iAmDevotee);
  // The request was accepted while this page was open.
  if (guide && !ask) return <Redirect href={{ pathname: '/guide/[id]', params: { id: guide.id, ...(change && { change }) } }} />;

  // Somebody I guide can still be the one I look for as my new counsellor.
  if (devotee && !ask && !change) return <Redirect href={{ pathname: '/devotee/[id]', params: { id: devotee.id } }} />;

  const trouble = personTrouble ?? (links ? null : linkTrouble);

  function retry() {
    setTrouble(null);
    setTurn(turn + 1);
    void people?.load();
  }

  if (person === null) {
    return (
      <Page>
        <EmptyState icon="account-off-outline" text="This person is not in the app any more." action={{ label: 'Back to People', onPress: () => openTab('/people') }} />
      </Page>
    );
  }
  if (!person || !links) return <Page>{trouble ? <TroubleState trouble={trouble} text={NO_INTERNET.find} onRetry={retry} /> : <Loading label="Loading this person" />}</Page>;

  const isHidden = person.role === null;
  return (
    <Page>
      <PersonTop person={person} locked={isHidden} lines={isHidden ? ['Hidden profile'] : [ROLES[person.role!].name, person.templeOrCity]} streak={person.streak} />
      <SharedSection person={id} shared={person.shared} />
      {isHidden && <Text variant="bodyLarge">You see only the name. Ask the person if this is really them before you send.</Text>}
      {open.some(({ status }) => status === 'pending') ? <OpenRequests person={id} /> : <AskButtons person={person} changing={change !== undefined} onAsk={setAsk} />}
      {ask && <AskWindow person={person} ask={ask} onClose={() => setAsk(null)} />}
    </Page>
  );
}

const styles = StyleSheet.create({
  asks: { gap: space.m },
  settings: { alignSelf: 'flex-start', marginLeft: -space.m },
  // The rows have side space of their own, so the window's is taken back.
  rows: { marginHorizontal: -space.l },
});
