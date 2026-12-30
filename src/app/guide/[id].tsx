// src/app/guide/[id].tsx
// The page of my mentor or counsellor: what they can do, asking a mentor to be the counsellor too, and ending the link.
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { people } from '@/features/account/account';
import { AskWindow } from '@/features/people/ask-window';
import { EndLink } from '@/features/people/end-link';
import { MissingLink, useLink } from '@/features/people/link-page';
import { OpenRequests } from '@/features/people/open-requests';
import { PersonTop } from '@/features/people/person-top';
import { Points } from '@/features/people/points';
import { between, canBecomeCounsellor } from '@/features/people/rules';
import type { Link } from '@/features/people/types';
import { useAction } from '@/features/people/use-action';
import { useMe, usePeople } from '@/features/people/use-people';
import { SharedSection } from '@/features/sharing/shared-section';
import { AppButton } from '@/ui/app-button';
import { Page } from '@/ui/page';
import { openTab } from '@/ui/tap-guard';

const isMyGuide = ({ status, iAmDevotee }: Link) => status === 'active' && iAmDevotee;

export default function GuideScreen() {
  const { id, change } = useLocalSearchParams<{ id: string; change?: string }>();
  const ending = useAction();
  const link = useLink(id, isMyGuide, ending.busy);
  const { people: known, links } = usePeople();
  const me = useMe();
  const [asking, setAsking] = useState(false);
  const guide = link?.person.id;

  useEffect(() => {
    if (guide) void people?.loadPerson(guide);
  }, [guide]);

  if (!link) return <MissingLink gone="This link has ended." back={{ label: 'Back to People', tab: '/people' }} />;

  const { person, kind } = link;
  const profile = known[person.id];
  const isWaiting = between(links ?? [], person.id).some(({ status, iAmDevotee }) => status === 'pending' && iAmDevotee);
  // The role is not known before the profile has come, and then the button must not jump in and out.
  const canAsk = profile && !isWaiting && canBecomeCounsellor(link, profile.role, me, change !== undefined);

  return (
    <Page>
      <PersonTop person={person} lines={[`Your ${kind}`, person.templeOrCity]} streak={profile?.streak} />
      <SharedSection person={person.id} shared={profile?.shared} />
      <Points header title={`What your ${kind} can do`} side="guide" />
      <OpenRequests person={person.id} />
      {canAsk && <AppButton look="filled" label="Ask to be my counsellor" onPress={() => setAsking(true)} />}
      <EndLink link={link} action={ending} onEnded={() => openTab('/people')} />
      {asking && <AskWindow person={person} ask={{ kind: 'counsellor', iAmDevotee: true }} onClose={() => setAsking(false)} />}
    </Page>
  );
}
