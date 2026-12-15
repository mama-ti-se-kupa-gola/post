import React, { createContext, useContext, useMemo } from 'react';

export type ThemeMode = 'black' | 'dark' | 'light';
export type AccentKey = 'indigo' | 'ocean' | 'sunset' | 'forest' | 'rose' | 'mono';

export type Palette = {
  mode: ThemeMode;
  isLight: boolean;
  bg: string;
  card: string;
  card2: string;
  border: string;
  text: string;
  sub: string;
  faint: string;
  track: string;
  primary: string;
  onPrimary: string;
  primarySoft: string;
  gradient: [string, string, string];
  success: string;
  warning: string;
  danger: string;
  water: string;
  overlay: string;
};

export const ACCENTS: Record<
  AccentKey,
  { name: string; gradient: [string, string, string]; primary: string; primaryLight?: string; onPrimary: string }
> = {
  indigo: { name: 'Indigo', gradient: ['#3D7BFF', '#8B5CF6', '#D946EF'], primary: '#4F8CFF', onPrimary: '#FFFFFF' },
  ocean: { name: 'Ocean', gradient: ['#06B6D4', '#3B82F6', '#6366F1'], primary: '#38BDF8', primaryLight: '#0EA5E9', onPrimary: '#04121C' },
  sunset: { name: 'Sunset', gradient: ['#FBBF24', '#F97316', '#EF4444'], primary: '#FB923C', primaryLight: '#EA580C', onPrimary: '#1C0A02' },
  forest: { name: 'Forest', gradient: ['#A3E635', '#22C55E', '#14B8A6'], primary: '#34D399', primaryLight: '#059669', onPrimary: '#03140D' },
  rose: { name: 'Rose', gradient: ['#FB7185', '#EC4899', '#A855F7'], primary: '#F472B6', primaryLight: '#DB2777', onPrimary: '#1F0612' },
  mono: { name: 'Mono', gradient: ['#71717A', '#D4D4D8', '#FFFFFF'], primary: '#E4E4E7', primaryLight: '#27272A', onPrimary: '#09090B' },
};

export function buildPalette(mode: ThemeMode, accent: AccentKey): Palette {
  const a = ACCENTS[accent];
  const isLight = mode === 'light';
  const primary = isLight && a.primaryLight ? a.primaryLight : a.primary;
  const onPrimary = isLight && accent === 'mono' ? '#FFFFFF' : a.onPrimary;
  const gradient: [string, string, string] =
    isLight && accent === 'mono' ? ['#D4D4D8', '#71717A', '#18181B'] : a.gradient;

  const base =
    mode === 'black'
      ? {
          bg: '#000000',
          card: '#111114',
          card2: '#1A1A20',
          border: '#22222A',
          text: '#F5F6FA',
          sub: '#9A9CA8',
          faint: '#5D5F6B',
          track: '#1B1B22',
          overlay: 'rgba(0,0,0,0.72)',
        }
      : mode === 'dark'
        ? {
            bg: '#0E1016',
            card: '#171A22',
            card2: '#1F232D',
            border: '#272B36',
            text: '#F2F4F8',
            sub: '#9BA1AF',
            faint: '#5F6574',
            track: '#232733',
            overlay: 'rgba(5,6,10,0.72)',
          }
        : {
            bg: '#F3F4F8',
            card: '#FFFFFF',
            card2: '#ECEEF4',
            border: '#E1E4EC',
            text: '#0D0F14',
            sub: '#5D6270',
            faint: '#A0A5B2',
            track: '#E3E6EE',
            overlay: 'rgba(10,12,20,0.45)',
          };

  return {
    mode,
    isLight,
    ...base,
    primary,
    onPrimary,
    primarySoft: hexToRgba(primary, isLight ? 0.12 : 0.16),
    gradient,
    success: isLight ? '#16A34A' : '#34D399',
    warning: isLight ? '#D97706' : '#FBBF24',
    danger: isLight ? '#DC2626' : '#F87171',
    water: isLight ? '#0284C7' : '#38BDF8',
  };
}

export function hexToRgba(hex: string, alpha: number): string {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Interpolate along a 3-stop gradient, t in [0,1]. */
export function gradientAt(stops: [string, string, string], t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const [a, b] = clamped < 0.5 ? [stops[0], stops[1]] : [stops[1], stops[2]];
  const local = clamped < 0.5 ? clamped / 0.5 : (clamped - 0.5) / 0.5;
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const mix = ca.map((v, i) => Math.round(v + (cb[i] - v) * local));
  return `rgb(${mix[0]},${mix[1]},${mix[2]})`;
}

export const FONTS = {
  regular: 'Nunito_400Regular',
  semibold: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  heavy: 'Nunito_800ExtraBold',
  black: 'Nunito_900Black',
} as const;

export type FontWeightKey = keyof typeof FONTS;

const ThemeContext = createContext<Palette>(buildPalette('black', 'indigo'));

export function ThemeProvider({
  mode,
  accent,
  children,
}: {
  mode: ThemeMode;
  accent: AccentKey;
  children: React.ReactNode;
}) {
  const palette = useMemo(() => buildPalette(mode, accent), [mode, accent]);
  return <ThemeContext.Provider value={palette}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Palette {
  return useContext(ThemeContext);
}
