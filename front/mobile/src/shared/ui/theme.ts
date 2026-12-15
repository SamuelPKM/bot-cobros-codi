import { StyleSheet, useColorScheme, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';

/** Lo que acepta StyleSheet.create: estilos con nombre. */
type NamedStyles = Record<string, ViewStyle | TextStyle | ImageStyle>;

/**
 * Mismos colores y letras que la web (front/web/src/app/globals.css): verde pino, tinta
 * verdosa y fondos casi blancos en claro; verde bosque y texto claro en oscuro. La app sigue
 * el tema del celular: los componentes leen la paleta con `usePalette()` o `themedStyles()`.
 */
export const lightPalette = {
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
};

export type Palette = typeof lightPalette;

/** El tema oscuro de la web: fondo verde bosque, texto claro y el pino más brillante. */
export const darkPalette: Palette = {
  // Fondos y texto
  background: '#0b1612', // paper
  surface: '#12201a', // card
  text: '#e6eee9', // ink
  textStrong: '#e6eee9',
  textSoft: '#c3d1ca',
  muted: '#95a79f', // muted
  subtle: '#7f9189',
  border: '#23352e', // line
  borderInput: '#33493f',
  neutralSurface: '#17281f',

  // Marca
  primary: '#5bbf95', // pine
  primaryPressed: '#4aa983',
  primaryDark: '#8fdcb9',
  brandDark: '#133b2e', // deep
  brandSoft: '#153027', // pine-soft
  brandSofter: '#1c3d31',
  brandText: '#8fdcb9',
  brandBright: '#10b981',
  accent: '#bef264', // lime-dot
  onPrimary: '#0b1612', // sobre el pino claro va texto oscuro, como en la web

  // Estados
  success: '#4ade80', // paid
  successSurface: '#132b22',
  successBorder: '#245441',
  warning: '#facc15', // pending
  warningSurface: '#262210',
  warningBorder: '#4a4119',
  pendingSurface: '#3a3212',
  pendingText: '#fde68a',
  danger: '#f0907f', // expired
  dangerInput: '#f0907f',
  dangerSurface: '#2c1814',
  dangerBorder: '#5a2a22',
  dangerText: '#f6b3a6',
};

/** La paleta del tema que tiene el celular (claro si no dice). */
export function usePalette(): Palette {
  return useColorScheme() === 'dark' ? darkPalette : lightPalette;
}

/**
 * Estilos que dependen del tema: se crean una vez por paleta y se reusan.
 * Uso: `const useStyles = themedStyles((palette) => ({ ... }))` y, en el componente,
 * `const styles = useStyles()`.
 */
export function themedStyles<S extends NamedStyles>(make: (palette: Palette) => S & NamedStyles) {
  const cache = new Map<Palette, Readonly<S>>();
  return function useStyles(): Readonly<S> {
    const palette = usePalette();
    const cached = cache.get(palette);
    if (cached) return cached;
    const styles = StyleSheet.create(make(palette));
    cache.set(palette, styles);
    return styles;
  };
}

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
