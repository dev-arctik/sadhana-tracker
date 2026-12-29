// src/app/devotee/[id].tsx
// The page of a devotee I guide: who they are, their mala streak, and ending the link. Their days come here in Phase 6 of the build plan.
import { useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { people } from '@/features/account/account';
import { EndLink } from '@/features/people/end-link';
import { MissingLink, useLink } from '@/features/people/link-page';
import { OpenRequests } from '@/features/people/open-requests';
import { PersonTop } from '@/features/people/person-top';
import type { Link } from '@/features/people/types';
import { useAction } from '@/features/people/use-action';
import { usePeople } from '@/features/people/use-people';
import { Page } from '@/ui/page';
import { openTab } from '@/ui/tap-guard';

const isMyDevotee = ({ status, iAmDevotee }: Link) => status === 'active' && !iAmDevotee;

export default function DevoteeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const ending = useAction();
  const link = useLink(id, isMyDevotee, ending.busy);
  const { streaks } = usePeople();
  const devotee = link?.person.id;

  useEffect(() => {
    if (devotee) void people?.loadStreak(devotee);
  }, [devotee]);

  if (!link) return <MissingLink gone="This link has ended." back={{ label: 'Back to my devotees', tab: '/devotees' }} />;

  const { person, kind } = link;
  return (
    <Page>
      <PersonTop person={person} lines={[`You are their ${kind}`, person.templeOrCity]} streak={streaks[person.id]} />
      <OpenRequests person={person.id} />
      <EndLink link={link} action={ending} onEnded={() => openTab('/devotees')} />
    </Page>
  );
}
