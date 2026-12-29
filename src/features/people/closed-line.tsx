// src/features/people/closed-line.tsx
// One quiet box in People that says that a request was declined or a link has ended. It stays until the person removes it.
import { StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { people } from '@/features/account/account';
import { AppButton } from '@/ui/app-button';
import { openScreen } from '@/ui/tap-guard';
import { radius, SIDE, space } from '@/ui/theme';

import type { Link } from './types';
import { sayClosed } from './words';

export function ClosedLine({ link, links }: { link: Link; links: Link[] }) {
  const { colors } = useTheme();
  const { heading, title, text, find } = sayClosed(link, links);
  const quiet = { color: colors.onSurfaceVariant };

  return (
    <View style={[styles.box, { backgroundColor: colors.elevation.level2 }]}>
      <Text variant="labelLarge" accessibilityRole="header" style={quiet}>{heading}</Text>
      <Text variant="titleMedium">{title}</Text>
      <Text variant="bodyLarge" style={quiet}>{text}</Text>
      <View style={styles.buttons}>
        <AppButton label="Remove" spokenLabel={`Remove: ${title}`} onPress={() => people!.closeNotice(link.id)} />
        {find && <AppButton label={find} onPress={() => openScreen('/search')} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginHorizontal: SIDE, padding: space.l, paddingBottom: space.s, borderRadius: radius.extraLarge, gap: space.xs },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginLeft: -space.m },
});
