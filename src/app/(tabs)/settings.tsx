// src/app/(tabs)/settings.tsx
// Settings tab: shows the installed version for now. Goal, sharing, reminder and account arrive in later phases.
import { nativeApplicationVersion, nativeBuildVersion } from 'expo-application';
import { Card, List, useTheme } from 'react-native-paper';

import { Screen } from '@/ui/screen';

export default function SettingsScreen() {
  const { colors } = useTheme();

  return (
    <Screen title="Settings">
      <Card mode="contained" style={{ backgroundColor: colors.elevation.level2 }}>
        <List.Item title="App version" description={`${nativeApplicationVersion} (${nativeBuildVersion})`} left={(props) => <List.Icon {...props} icon="information-outline" />} />
      </Card>
    </Screen>
  );
}
