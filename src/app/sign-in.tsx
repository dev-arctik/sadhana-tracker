// src/app/sign-in.tsx
// The first screen of a phone where nobody is signed in: what the app is, and one button that opens Google's page in the browser.
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { account, useAccount } from '@/features/account/account';
import { AppButton } from '@/ui/app-button';
import { Note } from '@/ui/note';
import { useIgnoreTapsOnArrival } from '@/ui/tap-guard';
import { radius, SIDE, space } from '@/ui/theme';

export default function SignInScreen() {
  const { colors } = useTheme();
  const { top, bottom } = useSafeAreaInsets();
  const state = useAccount();
  useIgnoreTapsOnArrival();

  if (state.step !== 'signIn') return null;
  const { busy, retry, problem } = state;

  return (
    <View style={[styles.fill, { backgroundColor: colors.background, paddingTop: top }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Image source={require('../../assets/images/icon.png')} style={styles.logo} accessible accessibilityRole="image" accessibilityLabel="Sadhana logo" />
        <View style={styles.words}>
          <Text variant="headlineLarge" accessibilityRole="header">Sign in to Sadhana</Text>
          {/* The design promises here that the card survives a change of phone. That becomes true when cards are sent to the server. */}
          <Text variant="bodyLarge" style={{ color: colors.onSurfaceVariant }}>New here? This also makes your account. For now, your cards stay on this phone only.</Text>
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: bottom + space.l }]}>
        {problem && <Note text={problem} />}
        <AppButton look="filled" busy={busy} label={retry ? 'Try again' : 'Continue with Google'} onPress={account.signIn} />
        {retry && !busy && <AppButton label="Use another account" onPress={account.signOut} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: SIDE, paddingVertical: space.xl, gap: space.xl },
  logo: { width: 88, height: 88, borderRadius: radius.largeIncreased },
  words: { gap: space.s },
  footer: { paddingHorizontal: SIDE, paddingTop: space.m, gap: space.s },
});
