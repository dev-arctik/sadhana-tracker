// src/features/account/account-rows.tsx
// The account in Settings: who is signed in, and signing out. Without a server there is no account and nothing is shown.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Divider, Text } from 'react-native-paper';

import { AppWindow } from '@/ui/app-window';
import { ListRow } from '@/ui/list-row';
import { SIDE } from '@/ui/theme';

import { account, useAccount } from './account';
import { ROLES } from './role-cards';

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
        <ListRow title="Sign out" text="Your cards stay on this phone" onPress={() => setAsking(true)} />
      </View>
      {asking && (
        <AppWindow
          title="Sign out?"
          onClose={() => setAsking(false)}
          actions={[
            { label: 'Stay signed in', onPress: () => setAsking(false) },
            {
              label: 'Sign out',
              onPress: () => {
                setAsking(false);
                account.signOut().catch(console.error);
              },
            },
          ]}>
          <Text variant="bodyLarge">Your cards stay on this phone. They are not sent anywhere yet, so you cannot see them on another phone.</Text>
          <Text variant="bodyLarge">To open them again, sign in with the same Google account.</Text>
        </AppWindow>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  title: { paddingHorizontal: SIDE },
  divider: { marginHorizontal: SIDE },
});
