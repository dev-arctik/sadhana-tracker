// src/features/account/account-rows.tsx
// The account in Settings: who is signed in, the role, and signing out. Without a server there is no account and nothing is shown.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Divider, Text } from 'react-native-paper';

import { ListRow } from '@/ui/list-row';
import { openScreen } from '@/ui/tap-guard';
import { SIDE } from '@/ui/theme';

import { useAccount } from './account';
import { ROLES } from './role-cards';
import { SignOutWindow } from './sign-out';

export function AccountRows() {
  const state = useAccount();
  const [asking, setAsking] = useState(false);

  if (state.step !== 'ready' || !state.profile) return null;
  const { name, role, templeOrCity } = state.profile;

  return (
    <>
      <Divider style={styles.divider} />
      <View>
        <Text variant="titleMedium" accessibilityRole="header" style={styles.title}>
          My account
        </Text>
        <ListRow title={name} text={[ROLES[role].name, templeOrCity].filter(Boolean).join(', ')} />
        <ListRow title="My role" text={ROLES[role].name} onPress={() => openScreen('/role')} />
        <ListRow title="Sign out" onPress={() => setAsking(true)} />
      </View>
      {asking && <SignOutWindow onClose={() => setAsking(false)} />}
    </>
  );
}

const styles = StyleSheet.create({
  title: { paddingHorizontal: SIDE },
  divider: { marginHorizontal: SIDE },
});
