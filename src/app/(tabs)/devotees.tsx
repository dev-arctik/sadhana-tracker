// src/app/(tabs)/devotees.tsx
// Devotees tab, only for a mentor or counsellor: the people they guide with the rounds of the last seven days, those who need a look first.
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { others, people } from '@/features/account/account';
import { useComments } from '@/features/comments/use-comments';
import { DayLetters, DevoteeRow } from '@/features/devotees/devotee-row';
import { sortDevotees, weekOf } from '@/features/devotees/rules';
import { useDevotees } from '@/features/devotees/use-devotees';
import { TroubleState } from '@/features/people/link-page';
import { useFresh } from '@/features/people/use-fresh';
import { useFreshLinks, usePeople, useSortedLinks } from '@/features/people/use-people';
import { NO_INTERNET, sayTrouble } from '@/features/people/words';
import { BELOW, Legend, MET } from '@/features/progress/legend';
import { needsServer } from '@/features/update/must-update';
import { useToday } from '@/lib/use-today';
import { EmptyState } from '@/ui/empty-state';
import { Loading } from '@/ui/loading';
import { Notice } from '@/ui/notice';
import { Screen } from '@/ui/screen';
import { openScreen } from '@/ui/tap-guard';
import { SIDE, space } from '@/ui/theme';

const load = async () => (others ? others.loadDevotees() : null);
const MEANINGS = [MET, BELOW, { text: 'Blank: not filled in' }];

function DevoteesScreen() {
  const today = useToday();
  useFreshLinks();
  const fresh = useFresh(load);
  const { links, trouble: linkTrouble, busy: linksBusy } = usePeople();
  const { list } = useDevotees();
  const { news } = useComments();
  const { devotees } = useSortedLinks();

  const trouble = linkTrouble ?? fresh.trouble;
  // Without a devotee the rest does not have to be waited for.
  const isKnown = links !== null && (devotees.length === 0 || (list !== null && news !== null));
  const entries = isKnown ? sortDevotees(devotees, list ?? [], news ?? []) : [];
  const count = entries.length;
  const days = weekOf(today);

  function retry() {
    void people?.load();
    fresh.retry();
  }

  return (
    <Screen
      title="My devotees"
      subtitle={count === 0 ? undefined : count === 1 ? '1 person' : `${count} people`}
      fullWidth
      sticky={
        count === 0
          ? undefined
          : {
              above: (
                <View style={styles.top}>
                  {trouble && <Notice text={trouble === 'offline' ? NO_INTERNET.old : sayTrouble(trouble)} action={{ label: 'Try again', onPress: retry }} />}
                  <View style={styles.words}>
                    <Text variant="bodyLarge">New comments come first. Then the longest time without a card. Then by name.</Text>
                    <Legend meanings={MEANINGS} />
                  </View>
                </View>
              ),
              part: <DayLetters days={days} />,
            }
      }>
      {!isKnown && !trouble && <Loading label="Loading your devotees" />}
      {!isKnown && trouble && <TroubleState trouble={trouble} text={NO_INTERNET.devotees} busy={linksBusy || fresh.busy} onRetry={retry} />}
      {isKnown && count === 0 && <EmptyState icon="account-heart-outline" title="No devotees yet" text="When you are linked with a devotee, you see their days here." action={{ label: 'Find a devotee', onPress: () => openScreen('/search') }} />}
      {count > 0 && (
        <View style={styles.list}>
          {entries.map((entry) => (
            <DevoteeRow key={entry.links[0].person.id} entry={entry} days={days} today={today} onPress={() => openScreen({ pathname: '/devotee/[id]', params: { id: entry.links[0].id } })} />
          ))}
        </View>
      )}
    </Screen>
  );
}

export default needsServer(DevoteesScreen);

const styles = StyleSheet.create({
  top: { gap: space.l },
  words: { paddingHorizontal: SIDE, gap: space.s },
  // Takes back the space of the page, so the letters stand right above the boxes.
  list: { marginTop: -space.l },
});
