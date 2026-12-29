// src/app/_layout.tsx
// Root of the app: puts the theme around every screen and holds the main navigation.
import { Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { PaperProvider } from 'react-native-paper';

import { TapGuard } from '@/ui/tap-guard';
import { useAppThemes } from '@/ui/theme';

export default function RootLayout() {
  const { paper, navigation } = useAppThemes();

  return (
    <TapGuard>
      <PaperProvider theme={paper}>
        <ThemeProvider value={navigation}>
          <Stack screenOptions={{ headerShown: false }} />
          <StatusBar style="auto" />
        </ThemeProvider>
      </PaperProvider>
    </TapGuard>
  );
}
