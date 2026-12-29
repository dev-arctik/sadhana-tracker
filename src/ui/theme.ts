// src/ui/theme.ts
// The app's colours and font from the approved design, given to React Native Paper and to the navigation.
import { DarkTheme as NavDark, DefaultTheme as NavLight } from 'expo-router';
import { useColorScheme } from 'react-native';
import { configureFonts, MD3DarkTheme, MD3LightTheme, type MD3Theme, useTheme } from 'react-native-paper';

const fonts = configureFonts({ config: { fontFamily: 'AnekLatin' } });

// Marigold is not a Material colour. It is used only when the person reaches their own goal.
export type AppTheme = MD3Theme & { colors: { goalMet: string; onGoalMet: string } };

export const useAppTheme = () => useTheme<AppTheme>();

export const lightTheme: AppTheme = {
  ...MD3LightTheme,
  fonts,
  colors: {
    ...MD3LightTheme.colors,
    goalMet: '#F2A01E',
    onGoalMet: '#2C1600',
    primary: '#00658A',
    onPrimary: '#FFFFFF',
    primaryContainer: '#C4E7FF',
    onPrimaryContainer: '#001E2C',
    secondaryContainer: '#D2E5F4',
    onSecondaryContainer: '#0B1D29',
    tertiary: '#8A5000',
    tertiaryContainer: '#FFDCBD',
    onTertiaryContainer: '#2C1600',
    background: '#F6FAFE',
    onBackground: '#181C1F',
    surface: '#F6FAFE',
    onSurface: '#181C1F',
    surfaceVariant: '#DFE3E7',
    onSurfaceVariant: '#41484D',
    outline: '#71787E',
    outlineVariant: '#C1C7CE',
    error: '#BA1A1A',
    elevation: { level0: 'transparent', level1: '#F0F4F8', level2: '#EAEEF2', level3: '#E5E9ED', level4: '#DFE3E7', level5: '#DFE3E7' },
  },
};

export const darkTheme: AppTheme = {
  ...MD3DarkTheme,
  fonts,
  colors: {
    ...MD3DarkTheme.colors,
    goalMet: '#FFB547',
    onGoalMet: '#2C1600',
    primary: '#7BD0FF',
    onPrimary: '#00344A',
    primaryContainer: '#004C69',
    onPrimaryContainer: '#C4E7FF',
    secondaryContainer: '#374955',
    onSecondaryContainer: '#D2E5F4',
    tertiary: '#FFB870',
    tertiaryContainer: '#693C00',
    onTertiaryContainer: '#FFDCBD',
    background: '#0F1417',
    onBackground: '#DFE3E7',
    surface: '#0F1417',
    onSurface: '#DFE3E7',
    surfaceVariant: '#313539',
    onSurfaceVariant: '#C1C7CE',
    outline: '#8B9198',
    outlineVariant: '#41484D',
    error: '#FFB4AB',
    elevation: { level0: 'transparent', level1: '#181C1F', level2: '#1C2024', level3: '#262B2E', level4: '#313539', level5: '#313539' },
  },
};

// Follows the phone's light or dark setting. The navigation needs its own copy, or the screen flashes white between tabs in the dark.
export function useAppThemes() {
  const isDark = useColorScheme() === 'dark';
  const paper = isDark ? darkTheme : lightTheme;
  const base = isDark ? NavDark : NavLight;
  const navigation = {
    ...base,
    colors: { ...base.colors, primary: paper.colors.primary, background: paper.colors.background, card: paper.colors.elevation.level2, text: paper.colors.onSurface, border: paper.colors.outlineVariant },
  };
  return { paper, navigation };
}
