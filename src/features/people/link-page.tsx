// src/features/people/link-page.tsx
// Finds the link that a page is about, and says what is the matter when it is not there: still loading, no internet, or closed by now.
import type { ReactNode } from 'react';
import { useState } from 'react';

import { people } from '@/features/account/account';
import { EmptyState } from '@/ui/empty-state';
import { Loading } from '@/ui/loading';
import { Page } from '@/ui/page';
import { openTab } from '@/ui/tap-guard';

import type { Trouble } from './people-store';
import type { Link } from './types';
import { usePeople } from './use-people';
import { NO_INTERNET, sayTrouble } from './words';

// The page of a link that I am just closing keeps showing it until the page itself is gone.
export function useLink(id: string, isRight: (link: Link) => boolean, isClosing: boolean): Link | null {
  const live = usePeople().links?.find((link) => link.id === id && isRight(link)) ?? null;
  const [last, setLast] = useState(live);
  if (live && live !== last) setLast(live);
  return live ?? (isClosing ? last : null);
}

// Fills a page with what went wrong and a way to try again.
export function TroubleState({ trouble, text, busy, onRetry }: { trouble: Trouble; text: string; busy?: boolean; onRetry: () => void }) {
  const action = { label: 'Try again', busy, onPress: onRetry };
  return trouble === 'offline' ? <EmptyState icon="wifi-off" title={NO_INTERNET.title} text={text} action={action} /> : <EmptyState icon="cloud-off-outline" text={sayTrouble(trouble)} action={action} />;
}

type Props = { title?: string; gone: string; back: { label: string; tab: '/people' | '/devotees' } };

export function MissingLink({ title, gone, back }: Props) {
  const { links, trouble, busy } = usePeople();
  let content: ReactNode;
  if (links) content = <EmptyState icon="link-off" text={gone} action={{ label: back.label, onPress: () => openTab(back.tab) }} />;
  else if (trouble) content = <TroubleState trouble={trouble} text={NO_INTERNET.guides} busy={busy} onRetry={() => void people?.load()} />;
  else content = <Loading label="Loading your people" />;
  return <Page title={title}>{content}</Page>;
}
