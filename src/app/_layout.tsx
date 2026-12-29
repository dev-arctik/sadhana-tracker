// src/app/_layout.tsx
// Root of the app: puts the theme around every screen and holds the main navigation. Which screens exist depends on whether somebody is signed in.
import { Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { PaperProvider } from 'react-native-paper';

import { useAccount } from '@/features/account/account';
import { CARD_SCREENS } from '@/lib/screens';
import { BehindWindows } from '@/ui/app-window';
import { TapGuard } from '@/ui/tap-guard';
import { useAppThemes } from '@/ui/theme';

export default function RootLayout() {
  const { paper, navigation } = useAppThemes();
  const { step } = useAccount();

  return (
    <TapGuard>
      <PaperProvider theme={paper}>
        <ThemeProvider value={navigation}>
          <BehindWindows>
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Protected guard={step === 'ready'}>
                {CARD_SCREENS.map((name) => (
                  <Stack.Screen key={name} name={name} />
                ))}
              </Stack.Protected>
              <Stack.Protected guard={step === 'start'}>
                <Stack.Screen name="start" />
              </Stack.Protected>
              <Stack.Protected guard={step === 'signIn'}>
                <Stack.Screen name="sign-in" />
              </Stack.Protected>
            </Stack>
          </BehindWindows>
          <StatusBar style="auto" />
        </ThemeProvider>
      </PaperProvider>
    </TapGuard>
  );
}
