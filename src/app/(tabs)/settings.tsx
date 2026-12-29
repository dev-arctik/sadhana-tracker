// src/app/(tabs)/settings.tsx
// Settings tab: the daily goal and the installed version for now. Sharing, reminder and account arrive in later phases.
import { nativeApplicationVersion, nativeBuildVersion } from 'expo-application';
import { StyleSheet, View } from 'react-native';
import { Divider, Text } from 'react-native-paper';

import { useGoal } from '@/features/card/use-card';
import { useToday } from '@/lib/use-today';
import { ListRow } from '@/ui/list-row';
import { Screen } from '@/ui/screen';
import { openScreen } from '@/ui/tap-guard';

export default function SettingsScreen() {
  const goal = useGoal(useToday());

  return (
    <Screen title="Settings" fullWidth>
      <View>
        <Text accessibilityRole="header" style={styles.title}>
          My sadhana
        </Text>
        <ListRow title="Daily mala goal" text={goal === 1 ? '1 round' : `${goal} rounds`} onPress={() => openScreen('/goal')} />
      </View>
      <Divider style={styles.divider} />
      <View>
        <Text accessibilityRole="header" style={styles.title}>
          App
        </Text>
        <ListRow title={`Version ${nativeApplicationVersion}`} text={`Build ${nativeBuildVersion}`} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 18, lineHeight: 24, fontWeight: '600', paddingHorizontal: 24 },
  divider: { marginHorizontal: 24 },
});
