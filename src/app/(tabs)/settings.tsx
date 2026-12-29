// src/app/(tabs)/settings.tsx
// Settings tab: the daily goal, changing the counsellor, the installed version and the account. Sharing and the reminder arrive in later phases.
import { nativeApplicationVersion, nativeBuildVersion } from 'expo-application';
import { StyleSheet, View } from 'react-native';
import { Divider, Text } from 'react-native-paper';

import { AccountRows } from '@/features/account/account-rows';
import { useGoal } from '@/features/card/use-card';
import { useSortedLinks } from '@/features/people/use-people';
import { useToday } from '@/lib/use-today';
import { ListRow } from '@/ui/list-row';
import { Screen } from '@/ui/screen';
import { openScreen } from '@/ui/tap-guard';
import { SIDE } from '@/ui/theme';

export default function SettingsScreen() {
  const goal = useGoal(useToday());
  const { counsellor, waiting } = useSortedLinks();
  const wish = waiting.find(({ iAmDevotee, kind }) => iAmDevotee && kind === 'counsellor');

  return (
    <Screen title="Settings" fullWidth>
      <View>
        <Text variant="titleMedium" accessibilityRole="header" style={styles.title}>
          My sadhana
        </Text>
        <ListRow title="Daily mala goal" text={goal === 1 ? '1 round' : `${goal} rounds`} onPress={() => openScreen('/goal')} />
      </View>
      {counsellor && (
        <>
          <Divider style={styles.divider} />
          <View>
            <Text variant="titleMedium" accessibilityRole="header" style={styles.title}>
              Sharing
            </Text>
            <ListRow title="Change my counsellor" text={wish ? `You asked ${wish.person.name}` : `${counsellor.person.name} stays until the new one accepts`} onPress={() => openScreen('/search?change=1')} />
          </View>
        </>
      )}
      <Divider style={styles.divider} />
      <View>
        <Text variant="titleMedium" accessibilityRole="header" style={styles.title}>
          App
        </Text>
        <ListRow title={`Version ${nativeApplicationVersion}`} text={`Build ${nativeBuildVersion}`} />
      </View>
      <AccountRows />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { paddingHorizontal: SIDE },
  divider: { marginHorizontal: SIDE },
});
