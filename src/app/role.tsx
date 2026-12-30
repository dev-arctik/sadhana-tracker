// src/app/role.tsx
// Change my role. The page says what changes with it before it is saved. The server refuses a role that my devotees could not have.
import { useState } from 'react';
import { Text } from 'react-native-paper';

import { people } from '@/features/account/account';
import { RoleCards } from '@/features/account/role-cards';
import type { Role } from '@/features/account/types';
import { useMyRole, usePeople } from '@/features/people/use-people';
import { ROLE_NOTES, sayRoleProblem } from '@/features/people/words';
import { needsServer } from '@/features/update/must-update';
import { EditPage } from '@/ui/edit-page';
import { Note } from '@/ui/note';

function RoleScreen() {
  const stored = useMyRole();
  const { me } = usePeople();
  const [chosen, setChosen] = useState<Role>(stored);
  const [problem, setProblem] = useState<string | null>(null);
  const isChanged = chosen !== stored;

  function choose(role: Role) {
    setChosen(role);
    setProblem(null);
  }

  function save() {
    if (!isChanged) return true;
    setProblem(null);
    return people!.changeRole(chosen).then((reason) => {
      setProblem(reason && sayRoleProblem(reason, stored, chosen));
      return reason === null;
    });
  }

  return (
    <EditPage title="My role" saveLabel="Save role" problem={problem} edit={{ changed: isChanged, restored: false, replaces: false, finish: () => {} }} onSave={save}>
      <RoleCards role={chosen} onChoose={choose} />
      {isChanged && <Note text={ROLE_NOTES[chosen]} />}
      <Text variant="bodyLarge">Your cards, your mentors and your counsellor stay as they are.</Text>
      {me && <Text variant="bodyLarge">{me.sharing.isVisible ? 'Anyone with an account can see your role.' : 'Your profile is hidden, so other people do not see your role.'}</Text>}
    </EditPage>
  );
}

export default needsServer(RoleScreen);
