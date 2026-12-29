// src/app/(tabs)/devotees.tsx
// Devotees tab, only for a mentor or counsellor: the people they guide. Their days come here in Phase 6 of the build plan.
import { View } from 'react-native';

import { people } from '@/features/account/account';
import { TroubleState } from '@/features/people/link-page';
import { PersonRow } from '@/features/people/person-row';
import { useFreshLinks, usePeople, useSortedLinks } from '@/features/people/use-people';
import { NO_INTERNET, sayTrouble } from '@/features/people/words';
import { EmptyState } from '@/ui/empty-state';
import { Loading } from '@/ui/loading';
import { Notice } from '@/ui/notice';
import { Screen } from '@/ui/screen';
import { openScreen } from '@/ui/tap-guard';

const retry = () => void people?.load();

export default function DevoteesScreen() {
  useFreshLinks();
  const { links, trouble, busy } = usePeople();
  const { devotees } = useSortedLinks();
  const count = devotees.length;

  return (
    <Screen title="My devotees" subtitle={count === 0 ? undefined : count === 1 ? '1 person' : `${count} people`} fullWidth>
      {!links && !trouble && <Loading label="Loading your devotees" />}
      {!links && trouble && <TroubleState trouble={trouble} text={NO_INTERNET.devotees} busy={busy} onRetry={retry} />}
      {links && trouble && <Notice text={trouble === 'offline' ? NO_INTERNET.old : sayTrouble(trouble)} action={{ label: 'Try again', onPress: retry }} />}
      {links && count === 0 && <EmptyState icon="account-heart-outline" title="No devotees yet" text="When you are linked with a devotee, you see their days here." action={{ label: 'Find a devotee', onPress: () => openScreen('/search') }} />}
      <View>
        {devotees.map(({ id, person, kind }) => (
          <PersonRow key={id} person={person} lines={[`You are their ${kind}`]} onPress={() => openScreen({ pathname: '/devotee/[id]', params: { id } })} />
        ))}
      </View>
    </Screen>
  );
}
