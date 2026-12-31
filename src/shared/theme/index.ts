import { useColorScheme } from 'react-native';

/** Every colour, size and spacing value of the app lives in this file (UIUX.md sections 2 to 4). */
export interface Palette {
  background: string;
  surface: string;
  text: string;
  textMuted: string;
  accent: string;
  onAccent: string;
  error: string;
  onError: string;
  controlBorder: string;
  divider: string;
  disabled: string;
  dotOn: string;
  dotOff: string;
  cover: string;
  scrim: string;
}

export const lightPalette: Palette = {
  background: '#F8FAFC',
  surface: '#FFFFFF',
  text: '#0F172A',
  textMuted: '#475569',
  accent: '#2563EB',
  onAccent: '#FFFFFF',
  error: '#B91C1C',
  onError: '#FFFFFF',
  controlBorder: '#64748B',
  divider: '#E2E8F0',
  disabled: '#94A3B8',
  dotOn: '#2563EB',
  dotOff: '#64748B',
  cover: '#F8FAFC',
  scrim: 'rgba(15, 23, 42, 0.45)',
};

export const darkPalette: Palette = {
  background: '#0B1220',
  surface: '#111A2E',
  text: '#F1F5F9',
  textMuted: '#A3B1C6',
  accent: '#60A5FA',
  onAccent: '#0B1220',
  error: '#FCA5A5',
  onError: '#0B1220',
  controlBorder: '#7C8CA5',
  divider: '#243049',
  disabled: '#64748B',
  dotOn: '#60A5FA',
  dotOff: '#7C8CA5',
  cover: '#0B1220',
  scrim: 'rgba(0, 0, 0, 0.6)',
};

export const space = {
  s1: 4,
  s2: 8,
  s3: 12,
  s4: 16,
  s5: 24,
  s6: 32,
} as const;

export const shape = {
  radius: 12,
  radiusSmall: 8,
  borderWidth: 1,
  focusRingWidth: 2,
  minTouch: 48,
  iconSize: 24,
  thumbnail: 56,
  /** Side of a photo slot on the form. */
  photoSlot: 96,
  /** Height of the tallest bar of the Trends chart. */
  barMaxHeight: 120,
  /** A week with no parking still shows a thin bar. */
  barMinHeight: 4,
  /** Narrowest column of the 8 week chart at normal text size, so 8 bars fit a 320 dp screen. */
  barNarrowWidth: 28,
  /** Room for the trend arrow and word, so the strength dots of all lines stand under each other. */
  trendWidth: 72,
  /** Side of one strength dot. */
  dot: 10,
  /** Height of the meter under a most used building. */
  meterHeight: 8,
} as const;

interface TextStyleToken {
  fontSize: number;
  fontWeight: '400' | '600' | '700';
  lineHeight: number;
}

export const type: Record<'title' | 'heading' | 'body' | 'label' | 'caption', TextStyleToken> = {
  title: { fontSize: 24, fontWeight: '700', lineHeight: 32 },
  heading: { fontSize: 18, fontWeight: '600', lineHeight: 26 },
  body: { fontSize: 16, fontWeight: '400', lineHeight: 24 },
  label: { fontSize: 14, fontWeight: '600', lineHeight: 20 },
  caption: { fontSize: 13, fontWeight: '400', lineHeight: 18 },
};

/** Largest system text size at which the level and lot fields still sit side by side. */
export const STACK_FONT_SCALE = 1.3;
/** Narrowest window width in dp at which the level and lot fields still sit side by side. */
export const STACK_WIDTH = 340;

export function usePalette(): Palette {
  return useColorScheme() === 'dark' ? darkPalette : lightPalette;
}
