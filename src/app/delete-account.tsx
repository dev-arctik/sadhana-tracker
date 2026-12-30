// src/app/delete-account.tsx
// Delete my account for good. The page is the only question: what goes, a tick, and the red button. It never says "deleted" or "not deleted" before the server has said so.
import { useEffect, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { account } from '@/features/account/account';
import { UNKNOWN } from '@/features/account/account-store';
import { ProblemText } from '@/features/people/problem-text';
import { useMyRole } from '@/features/people/use-people';
import { AppButton } from '@/ui/app-button';
import { CheckRow } from '@/ui/choice-list';
import { Note } from '@/ui/note';
import { goBack, Page } from '@/ui/page';
import { space } from '@/ui/theme';

const pointsFor = (isGuide: boolean) => [
  'All your daily cards and your mala streak',
  isGuide ? 'Your links with your mentors, your counsellor and your devotees' : 'Your links with your mentors and counsellor',
  isGuide ? 'All comments, also the ones you wrote to others, and the replies of your devotees' : 'All comments, also the ones you wrote to others',
  'Your name, your photo, and your temple or city',
];

export default function DeleteAccountScreen() {
  const isGuide = useMyRole() !== 'devotee';
  const [isSure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  // While the server is working, leaving would only hide what is happening.
  useEffect(() => {
    if (!busy) return;
    const listener = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => listener.remove();
  }, [busy]);

  // When it worked, the sign-in page has taken the place of this one.
  function run(work: () => Promise<string | null>) {
    setBusy(true);
    setProblem(null);
    void work()
      .then(setProblem)
      .finally(() => setBusy(false));
  }

  const isUnknown = problem === UNKNOWN;
  const leave = () => {
    if (!busy) goBack();
  };

  return (
    <Page
      title="Delete my account"
      onBack={leave}
      footer={
        isUnknown ? (
          <>
            <ProblemText text="The connection was lost, so we do not know yet if your account is deleted. Connect your phone, and the app will check." />
            <AppButton look="filled" label="Check again" onPress={() => run(account.checkDeleted)} />
          </>
        ) : (
          <>
            <ProblemText text={problem} />
            <AppButton look="outlined" danger busy={busy} disabled={!isSure} label={busy ? 'Deleting' : 'Delete my account'} onPress={() => run(account.deleteAccount)} />
            <AppButton look="filled" disabled={busy} label="Keep my account" onPress={leave} />
          </>
        )
      }>
      <View style={styles.points}>
        <Text variant="titleMedium" accessibilityRole="header">This removes, for ever:</Text>
        {pointsFor(isGuide).map((point) => (
          <View key={point} style={styles.point}>
            <Text variant="bodyLarge" accessibilityElementsHidden importantForAccessibility="no">•</Text>
            <Text variant="bodyLarge" style={styles.words}>{point}</Text>
          </View>
        ))}
      </View>
      <Note text="The person who looks after the app keeps safety copies. Your data is gone from those after 30 days." />
      {!isUnknown && <CheckRow label="I know this cannot be undone" chosen={isSure} disabled={busy} onPress={() => setSure(!isSure)} />}
    </Page>
  );
}

const styles = StyleSheet.create({
  points: { gap: space.s },
  point: { flexDirection: 'row', gap: space.s },
  words: { flex: 1 },
});
