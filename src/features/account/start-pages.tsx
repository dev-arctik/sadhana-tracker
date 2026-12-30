// src/features/account/start-pages.tsx
// The three steps after the first sign-in: name, role and daily goal. Every answer is kept on the phone, so closing the app loses nothing.
import { useEffect, useState } from 'react';
import { BackHandler } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { GoalPicker } from '@/features/card/goal-picker';
import { keepSoon } from '@/lib/keep-soon';
import { AppButton } from '@/ui/app-button';
import { Note } from '@/ui/note';
import { Page } from '@/ui/page';
import { ignoreTaps } from '@/ui/tap-guard';
import { TextField } from '@/ui/text-field';

import { account } from './account';
import { checkName, checkTempleOrCity, LIMITS } from './limits';
import { findWaitingPhoto } from './photo';
import { PhotoButton } from './photo-button';
import { RoleCards } from './role-cards';
import type { StartAnswers } from './types';

const TITLES = { 1: 'What is your name?', 2: 'How will you use the app?', 3: 'How many rounds a day?' };

type Problem = { field?: 'name' | 'templeOrCity'; message: string };

export function StartPages({ id }: { id: string }) {
  const { colors } = useTheme();
  const [answers, setAnswers] = useState(() => account.startAnswers(id));
  const [problem, setProblem] = useState<Problem | null>(null);
  const [busy, setBusy] = useState(false);
  const { step, name, templeOrCity, photo, role, goal } = answers;
  const cards = account.cardsWaiting(id);
  const quiet = { color: colors.onSurfaceVariant };

  function change(part: Partial<StartAnswers>) {
    setProblem(null);
    setAnswers((before) => ({ ...before, ...part }));
  }

  useEffect(() => keepSoon(() => account.keepAnswers(id, answers)), [id, answers]);

  useEffect(() => {
    findWaitingPhoto()
      .then((waiting) => waiting && setAnswers((before) => ({ ...before, photo: waiting })))
      .catch(console.error);
  }, []);

  function goTo(next: StartAnswers['step']) {
    ignoreTaps();
    change({ step: next });
  }

  // Before the first step comes the sign-in, where another account can be chosen. The answers wait for this one.
  function back() {
    if (busy) return;
    if (step > 1) return goTo((step - 1) as StartAnswers['step']);
    account.keepAnswers(id, answers);
    setBusy(true);
    account.signOut().catch(console.error).finally(() => setBusy(false));
  }

  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => listener.remove();
  });

  async function next() {
    if (step === 1) {
      const wrongName = checkName(name);
      const wrongPlace = checkTempleOrCity(templeOrCity);
      if (wrongName) return setProblem({ field: 'name', message: wrongName });
      if (wrongPlace) return setProblem({ field: 'templeOrCity', message: wrongPlace });
    }
    if (step < 3) return goTo((step + 1) as StartAnswers['step']);
    setProblem(null);
    setBusy(true);
    const message = await account.finishStart(answers);
    setBusy(false);
    if (message) setProblem({ message });
  }

  const problemOf = (field: Problem['field']) => (problem?.field === field ? problem?.message : null);

  return (
    <Page
      key={step}
      title={TITLES[step]}
      step={{ now: step, of: 3 }}
      onBack={back}
      footer={
        <>
          {problem && <Text variant="bodyLarge" accessibilityLiveRegion="assertive" style={{ color: colors.error }}>{problem.message}</Text>}
          <AppButton look="filled" busy={busy} label={step < 3 ? 'Next' : cards > 0 ? 'Open my cards' : 'Open my first card'} onPress={next} />
        </>
      }>
      {step === 1 && (
        <>
          {/* Above the photo, because on a small phone what stands below it is out of sight. */}
          <Text variant="bodyMedium" style={quiet}>Anyone with an account can see your photo and your temple or city. If you hide your profile, they see only your name.</Text>
          <PhotoButton photo={photo} onChange={(chosen) => change({ photo: chosen })} onProblem={(message) => setProblem(message ? { message } : null)} />
          <TextField label="Name" placeholder="The name devotees know you by" hint="People find you by this name." max={LIMITS.name} value={name} onChangeText={(text) => change({ name: text })} problem={problemOf('name')} autoCapitalize="words" autoComplete="name" />
          <TextField label="Temple or city (optional)" placeholder="For example Pune" hint="Helps when two people have the same name." max={LIMITS.templeOrCity} value={templeOrCity} onChangeText={(text) => change({ templeOrCity: text })} problem={problemOf('templeOrCity')} autoCapitalize="words" />
        </>
      )}
      {step === 2 && (
        <>
          <Text variant="bodyMedium" style={quiet}>Anyone with an account can see your role.</Text>
          <RoleCards role={role} onChoose={(chosen) => change({ role: chosen })} />
        </>
      )}
      {step === 3 && (
        <>
          <Text variant="bodyLarge" style={quiet}>A day counts for your streak when you reach this number. You can change it later in Settings.</Text>
          <GoalPicker goal={goal} onChange={(chosen) => change({ goal: chosen })} />
          {cards > 0 && <Note text={`${cards === 1 ? 'The card' : `The ${cards} cards`} already on this phone will belong to this account.`} />}
          <Text variant="bodyLarge" style={quiet}>Anyone with an account can see your mala streak. You can hide your profile in Settings.</Text>
        </>
      )}
    </Page>
  );
}
