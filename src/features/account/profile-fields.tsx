// src/features/account/profile-fields.tsx
// The two fields about a person, the same at the start and on the page My profile.
import { TextField } from '@/ui/text-field';

import { LIMITS } from './limits';

type Props = {
  name: string;
  templeOrCity: string;
  onName: (text: string) => void;
  onTempleOrCity: (text: string) => void;
  wrong: { field?: 'name' | 'templeOrCity'; message: string } | null;
};

export function ProfileFields({ name, templeOrCity, onName, onTempleOrCity, wrong }: Props) {
  const problemOf = (field: 'name' | 'templeOrCity') => (wrong?.field === field ? wrong.message : null);

  return (
    <>
      <TextField label="Name" placeholder="The name devotees know you by" hint="People find you by this name." max={LIMITS.name} value={name} onChangeText={onName} problem={problemOf('name')} autoCapitalize="words" autoComplete="name" />
      <TextField label="Temple or city (optional)" placeholder="For example Pune" hint="Helps when two people have the same name." max={LIMITS.templeOrCity} value={templeOrCity} onChangeText={onTempleOrCity} problem={problemOf('templeOrCity')} autoCapitalize="words" />
    </>
  );
}
