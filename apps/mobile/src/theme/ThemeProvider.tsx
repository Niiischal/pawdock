import React, { createContext, useContext } from 'react';
import { useColorScheme } from 'react-native';
import { colors, spacing, radius, typography, shadow, buttonHeight } from './tokens';
import type { ColorName } from './tokens';

type ColorSet = { [K in ColorName]: string };

type Theme = {
  colors: ColorSet;
  spacing: typeof spacing;
  radius: typeof radius;
  typography: typeof typography;
  shadow: typeof shadow;
  buttonHeight: typeof buttonHeight;
  isDark: boolean;
};

const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const theme: Theme = {
    colors: isDark ? colors.dark : colors.light,
    spacing,
    radius,
    typography,
    shadow,
    buttonHeight,
    isDark,
  };
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}

export type { Theme, ColorName };
