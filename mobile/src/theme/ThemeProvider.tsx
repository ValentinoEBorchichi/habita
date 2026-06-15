import { createContext, useContext, type ReactNode } from 'react';

type ThemeMode = 'light' | 'dark';

interface ThemeContextValue {
  mode: ThemeMode;
}

// Placeholder: the real ThemeProvider resolves light/dark by role and exposes
// the design-system tokens (see agt.md section 6) in a later phase.
const ThemeContext = createContext<ThemeContextValue>({ mode: 'light' });

export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <ThemeContext.Provider value={{ mode: 'light' }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
