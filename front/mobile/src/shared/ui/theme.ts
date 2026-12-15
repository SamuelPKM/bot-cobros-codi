/**
 * Mismos colores y letras que la web (front/web/src/app/globals.css, tema claro): verde pino,
 * tinta verdosa y fondos casi blancos. Solo modo claro.
 */
export const palette = {
  // Fondos y texto
  background: '#fcfdfc', // paper
  surface: '#ffffff', // card
  text: '#0f241d', // ink
  textStrong: '#0f241d', // ink
  textSoft: '#2e4239',
  muted: '#55675f', // muted
  subtle: '#6b7c74',
  border: '#e2e9e5', // line
  borderInput: '#cbd6d0',
  neutralSurface: '#f1f8f4', // band

  // Marca
  primary: '#047857', // pine
  primaryPressed: '#03664a',
  primaryDark: '#035640',
  brandDark: '#0f2a21', // deep
  brandSoft: '#e7f6ef', // pine-soft
  brandSofter: '#d3efe2',
  brandText: '#035640',
  brandBright: '#10b981', // el claro del degradado del logo
  accent: '#bef264', // lime-dot
  onPrimary: '#ffffff',

  // Estados
  success: '#047857', // paid
  successSurface: '#e7f6ef',
  successBorder: '#b6e2cd',
  warning: '#a16207', // pending
  warningSurface: '#fdf8e8',
  warningBorder: '#f1dc9c',
  pendingSurface: '#fbf0cf',
  pendingText: '#784905',
  danger: '#9f3a2c', // expired
  dangerInput: '#b5432f',
  dangerSurface: '#fbefec',
  dangerBorder: '#efc8bf',
  dangerText: '#83301f',
} as const;

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 16, full: 999 } as const;

/**
 * Hanken Grotesk por peso (en Android `fontWeight` no elige el archivo) y DM Mono para
 * claves y códigos, como en la web. Se cargan en src/app/_layout.tsx.
 */
export const fonts = {
  regular: 'HankenGrotesk_400Regular',
  medium: 'HankenGrotesk_500Medium',
  semibold: 'HankenGrotesk_600SemiBold',
  bold: 'HankenGrotesk_700Bold',
  figures: 'DMMono_500Medium',
} as const;
