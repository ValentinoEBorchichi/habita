import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { TextStyle } from 'react-native';

import { useAuth } from '@/features/auth/AuthProvider';

import { fontFamily } from './fonts';
import {
  darkColors,
  lightColors,
  radius,
  spacing,
  typography,
  type ColorTokens,
  type Radius,
  type Spacing,
  type TypeStyle,
  type Typography,
  type TypeVariant,
} from './tokens';

export type ThemeMode = 'light' | 'dark';

interface ThemeContextValue {
  mode: ThemeMode;
  colors: ColorTokens;
  spacing: Spacing;
  radius: Radius;
  typography: Typography;
  // Estilo de texto de RN listo para aplicar según la variante tipográfica.
  font: (variant: TypeVariant) => TextStyle;
}

function buildFont(variant: TypeVariant): TextStyle {
  const t: TypeStyle = typography[variant];
  const style: TextStyle = {
    fontFamily: fontFamily[t.weight],
    fontSize: t.fontSize,
    lineHeight: t.lineHeight,
  };
  if (t.letterSpacing) style.letterSpacing = t.letterSpacing;
  if (t.uppercase) style.textTransform = 'uppercase';
  return style;
}

function makeValue(mode: ThemeMode): ThemeContextValue {
  return {
    mode,
    colors: mode === 'dark' ? darkColors : lightColors,
    spacing,
    radius,
    typography,
    font: buildFont,
  };
}

const ThemeContext = createContext<ThemeContextValue>(makeValue('light'));

// Tema según el rol: autoridad = oscuro, el resto = claro. Se puede pasar `mode`
// para forzar un tema (lo usa la pantalla de prueba del sistema de diseño).
export function ThemeProvider({
  children,
  mode: forcedMode,
}: {
  children: ReactNode;
  mode?: ThemeMode;
}) {
  const { role } = useAuth();

  const value = useMemo<ThemeContextValue>(() => {
    const mode: ThemeMode = forcedMode ?? (role === 'authority' ? 'dark' : 'light');
    return makeValue(mode);
  }, [role, forcedMode]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
