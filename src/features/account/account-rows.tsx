// src/features/account/account-rows.tsx
// The account in Settings: who is signed in and the role, and at the very end signing out and deleting the account. Without a server there is no account and nothing is shown.
import { useState } from 'react';
import { View } from 'react-native';

import { ListRow } from '@/ui/list-row';
import { RowGroup } from '@/ui/row-group';
import { openScreen } from '@/ui/tap-guard';

import { useAccount } from './account';
import { ROLES } from './role-cards';
import { SignOutWindow } from './sign-out';

export function AccountRows() {
  const state = useAccount();
  if (state.step !== 'ready' || !state.profile) return null;
  const { name, role, templeOrCity } = state.profile;

  return (
    <RowGroup title="My account">
      <ListRow title={name} text={[ROLES[role].name, templeOrCity].filter(Boolean).join(', ')} onPress={() => openScreen('/profile')} />
      <ListRow title="My role" text={ROLES[role].name} onPress={() => openScreen('/role')} />
    </RowGroup>
  );
}

export function LeavingRows() {
  const state = useAccount();
  const [asking, setAsking] = useState(false);
  if (state.step !== 'ready' || !state.profile) return null;

  return (
    <RowGroup>
      <View>
        <ListRow danger title="Sign out" onPress={() => setAsking(true)} />
        <ListRow danger title="Delete my account" onPress={() => openScreen('/delete-account')} />
      </View>
      {asking && <SignOutWindow onClose={() => setAsking(false)} />}
    </RowGroup>
  );
}
