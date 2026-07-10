// Tokens del sistema de diseño. Tema claro = ciudadano, oscuro = autoridad.

export const lightColors = {
  primary50: '#E8F3EE',
  primary100: '#D6EDE3',
  primary300: '#5FA383',
  primary500: '#1A6B47',
  primary700: '#145439',
  primary900: '#0D3826',
  secondary: '#0E7C86',
  secondary100: '#D5EDEF',
  success: '#117A41',
  warning: '#E8920C',
  danger: '#D62828',
  info: '#2456C8',
  severityLow: '#0B7A52',
  severityMed: '#E8920C',
  severityHigh: '#C42B2B',
  bg: '#F7F9F8',
  surface: '#FFFFFF',
  surfaceVar: '#EEF2F0',
  border: '#D9E2DD',
  textPrimary: '#1A2420',
  textSecondary: '#51635B',
  textDisabled: '#9CA8A2',
  onPrimary: '#FFFFFF',
  onSeverityLow: '#FFFFFF',
  onSeverityMed: '#1A2420',
  onSeverityHigh: '#FFFFFF',
} as const;

// Solo se sobreescriben las claves que cambian; el resto hereda del tema claro.
export const darkColors = {
  ...lightColors,
  primary500: '#4FB585',
  primary300: '#3E8E68',
  bg: '#0E1512',
  surface: '#18211D',
  surfaceVar: '#232E29',
  border: '#2C3A33',
  textPrimary: '#ECF2EF',
  textSecondary: '#A8B5AF',
  textDisabled: '#5E6E66',
  onPrimary: '#0E1512',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
} as const;

export const radius = {
  sm: 10,
  md: 12,
  lg: 16,
  xl: 24,
  full: 999,
} as const;

export type FontWeightKey = 'regular' | 'medium' | 'semibold' | 'bold' | 'extrabold';

export interface TypeStyle {
  fontSize: number;
  lineHeight: number;
  weight: FontWeightKey;
  uppercase?: boolean;
  letterSpacing?: number;
}

export const typography = {
  h1: { fontSize: 28, lineHeight: Math.round(28 * 1.2), weight: 'bold' },
  h2: { fontSize: 20, lineHeight: Math.round(20 * 1.3), weight: 'bold' },
  h3: { fontSize: 16, lineHeight: Math.round(16 * 1.4), weight: 'semibold' },
  body: { fontSize: 14, lineHeight: Math.round(14 * 1.5), weight: 'regular' },
  bodyMed: { fontSize: 14, lineHeight: Math.round(14 * 1.5), weight: 'medium' },
  caption: { fontSize: 12, lineHeight: Math.round(12 * 1.4), weight: 'regular' },
  label: {
    fontSize: 10,
    lineHeight: Math.round(10 * 1.2),
    weight: 'bold',
    uppercase: true,
    letterSpacing: 0.4,
  },
} as const satisfies Record<string, TypeStyle>;

export type TypeVariant = keyof typeof typography;

// Tamaño mínimo de área táctil.
export const MIN_TOUCH_TARGET = 48;

export type ColorTokens = Record<keyof typeof lightColors, string>;
export type Spacing = typeof spacing;
export type Radius = typeof radius;
export type Typography = typeof typography;
