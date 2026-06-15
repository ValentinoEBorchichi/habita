import { createContext, useContext, useMemo, type ReactNode } from 'react';

import { useAuth } from '@/features/auth/AuthProvider';

import {
  darkColors,
  lightColors,
  radius,
  spacing,
  type ColorTokens,
} from './tokens';

type ThemeMode = 'light' | 'dark';

interface ThemeContextValue {
  mode: ThemeMode;
  colors: ColorTokens;
  spacing: typeof spacing;
  radius: typeof radius;
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: 'light',
  colors: lightColors,
  spacing,
  radius,
});

// Theme by role (agt.md §4.4): authority = dark, everyone else = light.
export function ThemeProvider({ children }: { children: ReactNode }) {
  const { role } = useAuth();

  const value = useMemo<ThemeContextValue>(() => {
    const mode: ThemeMode = role === 'authority' ? 'dark' : 'light';
    return {
      mode,
      colors: mode === 'dark' ? darkColors : lightColors,
      spacing,
      radius,
    };
  }, [role]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
