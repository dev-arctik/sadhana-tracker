// src/app/profile.tsx
// My profile: photo, name, and temple or city. It opens with what the server has just said, so a change from another phone is not written over by accident.
import { useEffect, useState } from 'react';
import { Text, useTheme } from 'react-native-paper';

import { people } from '@/features/account/account';
import { checkName, checkTempleOrCity } from '@/features/account/limits';
import { PhotoButton } from '@/features/account/photo-button';
import { ProfileFields } from '@/features/account/profile-fields';
import { TroubleState } from '@/features/people/link-page';
import { usePeople } from '@/features/people/use-people';
import { sayProfileProblem } from '@/features/people/words';
import { needsServer } from '@/features/update/must-update';
import { tidy } from '@/lib/tidy';
import { EditPage } from '@/ui/edit-page';
import { Loading } from '@/ui/loading';
import { Page } from '@/ui/page';

const TITLE = 'My profile';

type Problem = { field?: 'name' | 'templeOrCity'; message: string };

function Form() {
  const { colors } = useTheme();
  const { me, myPhoto } = usePeople();
  const [name, setName] = useState(me?.name ?? '');
  const [place, setPlace] = useState(me?.templeOrCity ?? '');
  const [photo, setPhoto] = useState(myPhoto ?? null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const isPhotoChanged = photo !== (myPhoto ?? null);
  const areWordsChanged = name !== (me?.name ?? '') || place !== (me?.templeOrCity ?? '');

  function save(): boolean | Promise<boolean> {
    const wrongName = checkName(name);
    const wrongPlace = checkTempleOrCity(place);
    if (wrongName || wrongPlace) {
      setProblem(wrongName ? { field: 'name', message: wrongName } : { field: 'templeOrCity', message: wrongPlace! });
      return false;
    }
    setProblem(null);
    if (!areWordsChanged && !isPhotoChanged) return true;
    return people!.saveProfile({ name: tidy(name), templeOrCity: tidy(place) || null }, isPhotoChanged ? photo : undefined).then((failed) => {
      const message = sayProfileProblem(failed, { words: areWordsChanged, photo: isPhotoChanged });
      setProblem(message === null ? null : { message });
      return message === null;
    });
  }

  const edit = { changed: isPhotoChanged || areWordsChanged, restored: false, replaces: false, finish: () => {} };
  const type = (set: (text: string) => void) => (text: string) => {
    set(text);
    setProblem(null);
  };

  return (
    <EditPage title={TITLE} saveLabel="Save profile" problem={problem?.message ?? null} edit={edit} onSave={save}>
      <PhotoButton photo={photo} onChange={setPhoto} onProblem={(message) => setProblem(message ? { message } : null)} />
      <ProfileFields name={name} templeOrCity={place} onName={type(setName)} onTempleOrCity={type(setPlace)} wrong={problem} />
      <Text variant="bodyLarge" style={{ color: colors.onSurfaceVariant }}>
        {me?.sharing.isVisible === false
          ? 'Your profile is hidden. Only your mentors and counsellor see your photo and your temple or city.'
          : 'Anyone with an account can see your photo and your temple or city. If you hide your profile, they see only your name.'}
      </Text>
    </EditPage>
  );
}

function ProfileScreen() {
  const [isOpen, setOpen] = useState(false);
  const [busy, setBusy] = useState(true);
  const [trouble, setTrouble] = useState<Awaited<ReturnType<NonNullable<typeof people>['loadMe']>>>(null);

  const load = () =>
    people!.loadMe().then((problem) => {
      setTrouble(problem);
      setOpen(problem === null);
      setBusy(false);
    });

  useEffect(() => void load(), []);

  if (isOpen) return <Form />;
  if (!trouble) return <Page title={TITLE}><Loading label="Loading your profile" /></Page>;

  function retry() {
    setBusy(true);
    void load();
  }

  return (
    <Page title={TITLE}>
      <TroubleState trouble={trouble} text="You need internet to change your profile." busy={busy} onRetry={retry} />
    </Page>
  );
}

export default needsServer(ProfileScreen);
