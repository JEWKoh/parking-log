import type { ReactNode } from 'react';
import { Text, type TextProps } from 'react-native';

import { type, usePalette, type Palette } from '@/shared/theme';

type Variant = keyof typeof type;
type Tone = 'text' | 'textMuted' | 'accent' | 'error' | 'onAccent';

interface AppTextProps extends Omit<TextProps, 'style'> {
  variant?: Variant;
  tone?: Tone;
  /** True for a number that changes with the data, so its digits keep one width. */
  tabular?: boolean;
  children?: ReactNode;
}

function colourFor(palette: Palette, tone: Tone): string {
  return palette[tone];
}

/** Text with the theme's type roles. It wraps and grows with the system text size. */
export function AppText({ variant = 'body', tone = 'text', tabular = false, children, ...rest }: AppTextProps) {
  const palette = usePalette();
  return (
    <Text {...rest} style={[type[variant], { color: colourFor(palette, tone) }, tabular ? { fontVariant: ['tabular-nums'] } : null]}>
      {children}
    </Text>
  );
}
