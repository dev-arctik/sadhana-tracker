// src/features/people/end-link.tsx
// The red button that ends a link, and the window that says first what stops for both.
import { useState } from 'react';
import { Text } from 'react-native-paper';

import { people } from '@/features/account/account';
import { AppButton } from '@/ui/app-button';
import { AppWindow } from '@/ui/app-window';

import { ProblemText } from './problem-text';
import type { Link } from './types';
import type { Action } from './use-action';
import { sayEnd, sayEndProblem } from './words';

export function EndLink({ link, action, onEnded }: { link: Link; action: Action; onEnded: () => void }) {
  const [asking, setAsking] = useState(false);
  const { busy, reason, run } = action;
  const close = () => !busy && setAsking(false);

  return (
    <>
      <AppButton look="outlined" danger label="End this link" onPress={() => setAsking(true)} />
      {asking && (
        <AppWindow
          title={`End the link with ${link.person.name}?`}
          onClose={close}
          actions={[
            { label: 'Keep the link', onPress: close },
            { label: busy ? 'Ending' : 'End the link', danger: true, busy, onPress: () => run(() => people!.end(link.id), onEnded) },
          ]}>
          {sayEnd(link).map((text) => (
            <Text key={text} variant="bodyLarge">{text}</Text>
          ))}
          <ProblemText text={reason && sayEndProblem(reason)} />
        </AppWindow>
      )}
    </>
  );
}
