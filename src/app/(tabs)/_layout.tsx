// src/app/(tabs)/_layout.tsx
// The bottom bar with the main tabs. Devotees is only there for a mentor or counsellor, and a dot on People means that a request waits for my answer. Uses Android's own Material 3 bar, so it behaves like other Android apps.
// A version that is too old shows one page in place of the tabs, until the person asks for their own card.
import { NativeTabs } from 'expo-router/native-tabs';
import { useWindowDimensions } from 'react-native';
import { useTheme } from 'react-native-paper';

import { useMyRole, useSortedLinks } from '@/features/people/use-people';
import { useTouchedReminder } from '@/features/reminder/use-reminder';
import { MustUpdate } from '@/features/update/must-update';
import { useUpdates } from '@/features/update/use-updates';

// The names have to fit next to each other, so they grow less than other text, and five of them less than four. At the largest text size they would be cut off.
const MOST_GROWTH = { four: 1.4, five: 1.25 };

export default function TabsLayout() {
  const { colors, fonts } = useTheme();
  const { verdict, isPutOff } = useUpdates();
  const { fontScale } = useWindowDimensions();
  const isGuide = useMyRole() !== 'devotee';
  const mustAnswer = useSortedLinks().toAnswer.length > 0;
  const fontSize = (fonts.labelMedium.fontSize * Math.min(fontScale, isGuide ? MOST_GROWTH.five : MOST_GROWTH.four)) / fontScale;

  useTouchedReminder();

  if (verdict === 'must' && !isPutOff) return <MustUpdate />;

  return (
    <NativeTabs
      backgroundColor={colors.elevation.level2}
      indicatorColor={colors.secondaryContainer}
      iconColor={{ default: colors.onSurfaceVariant, selected: colors.onSecondaryContainer }}
      labelVisibilityMode="labeled"
      labelStyle={{
        default: { fontFamily: 'AnekLatin', fontSize, fontWeight: '500', color: colors.onSurfaceVariant },
        selected: { fontFamily: 'AnekLatin', fontSize, fontWeight: '700', color: colors.onSurface },
      }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Icon md="sunny" />
        <NativeTabs.Trigger.Label>Today</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="progress">
        <NativeTabs.Trigger.Icon md="bar_chart" />
        <NativeTabs.Trigger.Label>Progress</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="devotees" hidden={!isGuide}>
        <NativeTabs.Trigger.Icon md="volunteer_activism" />
        <NativeTabs.Trigger.Label>Devotees</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="people" accessibilityLabel={mustAnswer ? 'People, a request is waiting' : 'People'}>
        <NativeTabs.Trigger.Icon md="group" />
        <NativeTabs.Trigger.Label>People</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Badge hidden={!mustAnswer} />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Icon md="tune" />
        <NativeTabs.Trigger.Label>Settings</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
