// src/features/people/end-link.tsx
// Ending a link: the red button on the page of a guide, and the window that says first what stops for both.
import { useState } from 'react';
import { Text } from 'react-native-paper';

import { people } from '@/features/account/account';
import { AppButton } from '@/ui/app-button';
import { AppWindow } from '@/ui/app-window';

import { ProblemText } from './problem-text';
import type { Link } from './types';
import type { Action } from './use-action';
import { usePeople } from './use-people';
import { sayEnd, sayEndProblem } from './words';

export const END_LINK = 'End this link';

type Props = { link: Link; action: Action; onEnded: () => void };

export function EndLinkWindow({ link, action: { busy, reason, run }, onEnded, onClose }: Props & { onClose: () => void }) {
  const { links } = usePeople();
  const close = () => !busy && onClose();

  return (
    <AppWindow
      title={`End the link with ${link.person.name}?`}
      onClose={close}
      actions={[
        { label: 'Keep the link', onPress: close },
        { label: busy ? 'Ending' : 'End the link', danger: true, busy, onPress: () => run(() => people!.end(link.id), onEnded) },
      ]}>
      {sayEnd(link, links ?? []).map((text) => (
        <Text key={text} variant="bodyLarge">{text}</Text>
      ))}
      <ProblemText text={reason && sayEndProblem(reason)} />
    </AppWindow>
  );
}

export function EndLink(props: Props) {
  const [asking, setAsking] = useState(false);

  return (
    <>
      <AppButton look="outlined" danger label={END_LINK} onPress={() => setAsking(true)} />
      {asking && <EndLinkWindow {...props} onClose={() => setAsking(false)} />}
    </>
  );
}
