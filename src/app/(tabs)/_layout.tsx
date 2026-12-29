// src/app/(tabs)/_layout.tsx
// The bottom bar with the four main tabs. Uses Android's own Material 3 bar, so it behaves like other Android apps.
import { NativeTabs } from 'expo-router/native-tabs';
import { useWindowDimensions } from 'react-native';
import { useTheme } from 'react-native-paper';

// Four names have to fit next to each other, so they grow less than other text. At the largest text size they would be cut off.
const MOST_GROWTH = 1.4;

export default function TabsLayout() {
  const { colors, fonts } = useTheme();
  const { fontScale } = useWindowDimensions();
  const fontSize = (fonts.labelMedium.fontSize * Math.min(fontScale, MOST_GROWTH)) / fontScale;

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
      <NativeTabs.Trigger name="people">
        <NativeTabs.Trigger.Icon md="group" />
        <NativeTabs.Trigger.Label>People</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Icon md="tune" />
        <NativeTabs.Trigger.Label>Settings</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
