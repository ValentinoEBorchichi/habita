/**
 * Design-system tokens (agt.md §6). Light = citizen, dark = authority.
 * Only the subset needed by the auth flow is filled in for now; extend per phase.
 */

export const lightColors = {
  primary50: '#E8F3EE',
  primary100: '#D6EDE3',
  primary300: '#5FA383',
  primary500: '#1A6B47',
  primary700: '#145439',
  primary900: '#0D3826',
  secondary: '#0E7C86',
  success: '#117A41',
  warning: '#E8920C',
  danger: '#D62828',
  info: '#2456C8',
  bg: '#F7F9F8',
  surface: '#FFFFFF',
  surfaceVar: '#EEF2F0',
  border: '#D9E2DD',
  textPrimary: '#1A2420',
  textSecondary: '#51635B',
  textDisabled: '#9CA8A2',
} as const;

export const darkColors = {
  ...lightColors,
  primary500: '#4FB585',
  bg: '#0E1512',
  surface: '#18211D',
  surfaceVar: '#232E29',
  border: '#2C3A33',
  textPrimary: '#ECF2EF',
  textSecondary: '#A8B5AF',
} as const;

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 } as const;

export const radius = { sm: 10, md: 12, lg: 16, xl: 24, full: 999 } as const;

export type ColorTokens = Record<keyof typeof lightColors, string>;
