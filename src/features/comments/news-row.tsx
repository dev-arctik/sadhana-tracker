// src/features/comments/news-row.tsx
// The row on Today that leads to an earlier day of mine with a new comment. Only one at a time: when that day was read, the next one takes its place.
import { StyleSheet, View } from 'react-native';
import { Icon, Text, TouchableRipple, useTheme } from 'react-native-paper';

import { openDay } from '@/features/card/open-day';
import { nameOf } from '@/features/people/rules';
import { usePeople } from '@/features/people/use-people';
import { longDate } from '@/lib/dates';
import { radius, SIDE, space } from '@/ui/theme';

import { newestDay } from './rules';
import { useComments, useFreshNews } from './use-comments';

export function NewsRow({ today }: { today: string }) {
  const { colors } = useTheme();
  useFreshNews();
  const { account, news } = useComments();
  const people = usePeople();
  const newest = account && news && newestDay(news, account, today);

  if (!newest) return null;

  const title = `New comment from ${nameOf(people, newest.guide)}`;
  const day = `On ${longDate(newest.day, today)}`;
  return (
    <TouchableRipple borderless accessibilityRole="button" accessibilityLabel={`${title}. ${day}`} onPress={() => openDay(newest.day, today)} style={[styles.box, { backgroundColor: colors.primaryContainer }]}>
      <View style={styles.row}>
        <Icon source="comment-text-outline" size={24} color={colors.onPrimaryContainer} />
        <View style={styles.words}>
          <Text variant="titleMedium" style={{ color: colors.onPrimaryContainer }}>{title}</Text>
          <Text variant="bodyMedium" style={{ color: colors.onPrimaryContainer }}>{day}</Text>
        </View>
        <Icon source="chevron-right" size={24} color={colors.onPrimaryContainer} />
      </View>
    </TouchableRipple>
  );
}

const styles = StyleSheet.create({
  box: { marginHorizontal: SIDE, borderRadius: radius.large },
  row: { minHeight: 64, paddingHorizontal: space.l, paddingVertical: space.s, flexDirection: 'row', alignItems: 'center', gap: space.l },
  words: { flex: 1 },
});
