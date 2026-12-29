// src/features/people/guide-offer.tsx
// The box on Today that offers to find a mentor or counsellor. It goes for good with "Not now", or as soon as there is a link or a request.
import { StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { people } from '@/features/account/account';
import { AppButton } from '@/ui/app-button';
import { openScreen } from '@/ui/tap-guard';
import { radius, SIDE, space } from '@/ui/theme';

import { OFFER } from './people-store';
import { usePeople } from './use-people';

export function GuideOffer() {
  const { colors } = useTheme();
  const { links, closed } = usePeople();

  if (links?.length !== 0 || closed.has(OFFER)) return null;

  return (
    <View style={[styles.box, { backgroundColor: colors.elevation.level2 }]}>
      <Text variant="titleMedium" accessibilityRole="header">Do you have a mentor or counsellor?</Text>
      <Text variant="bodyLarge" style={{ color: colors.onSurfaceVariant }}>They can follow your days and write to you.</Text>
      <View style={styles.buttons}>
        <AppButton label="Not now" look="quiet" onPress={() => people!.closeNotice(OFFER)} />
        <AppButton label="Find them" onPress={() => openScreen('/search')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginHorizontal: SIDE, padding: space.l, paddingBottom: space.s, borderRadius: radius.extraLarge, gap: space.xs },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: space.s, marginRight: -space.m },
});
