// src/app/role.tsx
// Change my role. The page says what changes with it before it is saved, and follows a change from another phone. The server refuses a role that my devotees could not have.
import { useState } from 'react';
import { Text } from 'react-native-paper';

import { people } from '@/features/account/account';
import { RoleCards } from '@/features/account/role-cards';
import type { Role } from '@/features/account/types';
import { follow, type Form } from '@/features/card/follow';
import { useMyRole, usePeople } from '@/features/people/use-people';
import { ROLE_NOTES, sayRoleProblem } from '@/features/people/words';
import { needsServer } from '@/features/update/must-update';
import { EditPage } from '@/ui/edit-page';
import { Note } from '@/ui/note';

const contentOf = (role: Role) => role;

function RoleScreen() {
  const stored = useMyRole();
  const { me } = usePeople();
  const [form, setForm] = useState<Form<Role>>({ value: stored, startedFrom: stored });
  const [isSaving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  // Without this a page that nobody touched would put the old role back after a change on another phone.
  const now = follow(form, stored, contentOf);
  if (now.form !== form) setForm(now.form);
  const { changed, replaces } = now;
  const chosen = now.form.value;

  function choose(role: Role) {
    setForm({ ...now.form, value: role });
    setProblem(null);
  }

  function save() {
    if (!changed) return true;
    setProblem(null);
    setSaving(true);
    return people!.changeRole(chosen).then((reason) => {
      setSaving(false);
      setProblem(reason && sayRoleProblem(reason, stored, chosen));
      return reason === null;
    });
  }

  return (
    <EditPage title="My role" saveLabel="Save role" problem={problem} edit={{ changed, restored: false, replaces, finish: () => {} }} onSave={save}>
      <RoleCards role={chosen} locked={isSaving} onChoose={choose} />
      {changed && <Note text={ROLE_NOTES[chosen]} />}
      <Text variant="bodyLarge">Your cards, your mentors and your counsellor stay as they are.</Text>
      {me && <Text variant="bodyLarge">{me.sharing.isVisible ? 'Anyone with an account can see your role.' : 'Your profile is hidden, so other people do not see your role.'}</Text>}
    </EditPage>
  );
}

export default needsServer(RoleScreen);
