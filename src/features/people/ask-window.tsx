// src/features/people/ask-window.tsx
// The last question before a request is sent. It says exactly what the other person, or I, can see after a yes.
import { AccessibilityInfo } from 'react-native';
import { Text } from 'react-native-paper';

import { people } from '@/features/account/account';
import { AppWindow } from '@/ui/app-window';
import { openTab } from '@/ui/tap-guard';

import { Points } from './points';
import { ProblemText } from './problem-text';
import { myCounsellor } from './rules';
import type { Ask } from './types';
import { useAction } from './use-action';
import { usePeople } from './use-people';
import { sayAskProblem, sayAskTitle } from './words';

type Props = { person: { id: string; name: string }; ask: Ask; onClose: () => void };

export function AskWindow({ person, ask, onClose }: Props) {
  const { busy, reason, run } = useAction();
  const counsellor = myCounsellor(usePeople().links ?? []);
  const { iAmDevotee, kind } = ask;

  // The request in the list is the sign that it worked. Only the screen reader needs a word.
  const leave = () => {
    AccessibilityInfo.announceForAccessibility('Request sent');
    openTab('/people');
  };
  const send = () =>
    run(async () => {
      const answer = await people!.ask(person.id, ask);
      // The role or the whole account may have changed, and the page behind this window must show it.
      if (answer) void people!.loadPerson(person.id);
      return answer;
    }, leave);

  return (
    <AppWindow
      title={sayAskTitle(ask, person.name)}
      // What is on its way cannot be taken back here, so the window waits for the answer.
      onClose={() => !busy && onClose()}
      actions={[
        { label: 'Cancel', onPress: () => !busy && onClose() },
        { label: busy ? 'Sending' : 'Send request', busy, onPress: send },
      ]}>
      <Points title={iAmDevotee ? 'If they accept, they can:' : 'If they accept, you can:'} side={iAmDevotee ? 'guide' : 'devotee'} />
      {iAmDevotee && kind === 'counsellor' && counsellor && (
        <Text variant="bodyLarge">{`${counsellor.person.name} stays your counsellor until ${person.name} accepts. Then ${counsellor.person.name} can no longer see your full cards or read the comments between you.`}</Text>
      )}
      <Text variant="bodyLarge">{iAmDevotee ? 'You can end this any time in People.' : 'Both of you can end this any time.'}</Text>
      <ProblemText text={reason && sayAskProblem(reason, ask, person.name)} />
    </AppWindow>
  );
}
