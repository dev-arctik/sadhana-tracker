// src/ui/theme.ts
// The look of the app in one place: colours, text sizes, corners and spaces. Screens take every size from here, so they stay alike.
// The colours and the font are from the approved design, the sizes are the steps of Material 3.
import { DarkTheme as NavDark, DefaultTheme as NavLight } from 'expo-router';
import { useColorScheme } from 'react-native';
import { configureFonts, MD3DarkTheme, MD3LightTheme, type MD3Theme, useTheme } from 'react-native-paper';

// Material's space between letters is made for its own font, so it is left out.
const scale = configureFonts({ config: { fontFamily: 'AnekLatin', letterSpacing: 0 } });

// Material's text sizes with the design's bolder titles.
const fonts = {
  ...scale,
  // The one size that is not in the scale: the rounds of today and the goal must be seen first.
  hero: { ...scale.displayLarge, fontSize: 64, lineHeight: 72, fontWeight: '600' },
  displayMedium: { ...scale.displayMedium, fontWeight: '600' },
  headlineLarge: { ...scale.headlineLarge, fontWeight: '600' },
  headlineMedium: { ...scale.headlineMedium, fontWeight: '600' },
  headlineSmall: { ...scale.headlineSmall, fontWeight: '600' },
  titleLarge: { ...scale.titleLarge, fontWeight: '600' },
  titleMedium: { ...scale.titleMedium, fontWeight: '600' },
  titleSmall: { ...scale.titleSmall, fontWeight: '600' },
} as const;

// Material's corners, by its own names.
export const radius = { extraSmall: 4, small: 8, medium: 12, large: 16, largeIncreased: 20, extraLarge: 28, full: 999 } as const;
// The corners of every text field.
export const fieldOutline = { borderRadius: radius.medium } as const;

// group is the space between the questions of a form, larger than anything inside one question.
export const space = { xxs: 2, xs: 4, s: 8, m: 12, l: 16, xl: 24, group: 28 } as const;

// The space left and right of everything on every screen, so titles, rows, boxes and buttons start on the same line.
export const SIDE = space.l;

// Nothing that can be touched is smaller than this.
export const TOUCH = 48;

export const iconButton = { width: TOUCH, height: TOUCH, margin: 0 } as const;

// Marigold is not a Material colour. It is used only when the person reaches their own goal.
export type AppTheme = MD3Theme & { colors: { goalMet: string; onGoalMet: string }; fonts: typeof fonts };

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
