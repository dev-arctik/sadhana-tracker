// src/features/sharing/shared-section.tsx
// What a person shows of their last 7 days, on their page: one row for each part, which opens the days. Nothing is said when they show nothing.
import { StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { ITEMS } from '@/features/card/items';
import { useIs24Hour } from '@/lib/use-24-hour';
import { ListRow } from '@/ui/list-row';
import { openScreen } from '@/ui/tap-guard';
import { SIDE, space } from '@/ui/theme';

import type { Shared } from './types';
import { sayWeek } from './words';

export function SharedSection({ person, shared }: { person: string; shared: Shared | null | undefined }) {
  const { colors } = useTheme();
  const is24 = useIs24Hour();
  if (!shared) return null;

  return (
    <View style={styles.section}>
      <View>
        <Text variant="titleMedium" accessibilityRole="header">Also shared</Text>
        <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>Last 7 days only</Text>
      </View>
      {shared.items.length === 0 && <Text variant="bodyLarge">Nothing in the last 7 days.</Text>}
      <View style={styles.rows}>
        {shared.items.map((item) => {
          const text = sayWeek(item, shared.days, is24);
          return <ListRow key={item} icon={ITEMS[item].icon} title={ITEMS[item].title} text={text ?? 'Not filled in'} onPress={text === null ? undefined : () => openScreen({ pathname: '/shared/[id]', params: { id: person, item } })} />;
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.s },
  // The rows have side space of their own, so the page's is taken back.
  rows: { marginHorizontal: -SIDE },
});
