// src/app/_layout.tsx
// Root of the app: puts the theme around every screen and holds the main navigation.
import { Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { PaperProvider } from 'react-native-paper';
import { enGB, registerTranslation } from 'react-native-paper-dates';

import { useAppThemes } from '@/ui/theme';

// The date and time pickers show no words without this.
registerTranslation('en-GB', enGB);

export default function RootLayout() {
  const { paper, navigation } = useAppThemes();

  return (
    <PaperProvider theme={paper}>
      <ThemeProvider value={navigation}>
        <Stack screenOptions={{ headerShown: false }} />
        <StatusBar style="auto" />
      </ThemeProvider>
    </PaperProvider>
  );
}
