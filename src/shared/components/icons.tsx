import { View, type ViewStyle } from 'react-native';

import { shape, usePalette } from '@/shared/theme';

interface IconProps {
  /** Spoken label. An icon without a label is hidden from screen readers. */
  label?: string;
  tone?: 'text' | 'accent' | 'error' | 'onAccent' | 'textMuted';
}

const STROKE = 2;
const SIZE = shape.iconSize;

function Frame({ label, children }: { label?: string; children: React.ReactNode }) {
  const labelled = label
    ? ({ accessible: true, accessibilityRole: 'image', accessibilityLabel: label } as const)
    : ({ accessible: false, importantForAccessibility: 'no-hide-descendants' } as const);
  return (
    <View {...labelled} style={{ width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' }}>
      {children}
    </View>
  );
}

function useTone(tone: IconProps['tone']): string {
  const palette = usePalette();
  return palette[tone ?? 'text'];
}

/** A house drawn with a roof and a body. */
export function HomeIcon({ label, tone }: IconProps) {
  const colour = useTone(tone);
  return (
    <Frame label={label}>
      <View
        style={{
          width: 0,
          height: 0,
          borderLeftWidth: 11,
          borderRightWidth: 11,
          borderBottomWidth: 9,
          borderLeftColor: 'transparent',
          borderRightColor: 'transparent',
          borderBottomColor: colour,
        }}
      />
      <View style={{ width: 14, height: 10, backgroundColor: colour }} />
    </Frame>
  );
}

export function CheckIcon({ label, tone }: IconProps) {
  const colour = useTone(tone);
  return (
    <Frame label={label}>
      <View
        style={{
          width: 8,
          height: 15,
          borderRightWidth: STROKE + 1,
          borderBottomWidth: STROKE + 1,
          borderColor: colour,
          transform: [{ rotate: '45deg' }, { translateY: -2 }],
        }}
      />
    </Frame>
  );
}

export function CloseIcon({ label, tone }: IconProps) {
  const colour = useTone(tone);
  const bar: ViewStyle = {
    position: 'absolute',
    width: 18,
    height: STROKE + 1,
    backgroundColor: colour,
  };
  return (
    <Frame label={label}>
      <View style={[bar, { transform: [{ rotate: '45deg' }] }]} />
      <View style={[bar, { transform: [{ rotate: '-45deg' }] }]} />
    </Frame>
  );
}

type Direction = 'left' | 'right' | 'down' | 'up';

const ROTATION: Record<Direction, string> = { left: '135deg', right: '-45deg', down: '45deg', up: '-135deg' };

export function ChevronIcon({
  direction,
  label,
  tone,
}: IconProps & { direction: Direction }) {
  const colour = useTone(tone);
  return (
    <Frame label={label}>
      <View
        style={{
          width: 10,
          height: 10,
          borderRightWidth: STROKE + 1,
          borderBottomWidth: STROKE + 1,
          borderColor: colour,
          transform: [{ rotate: ROTATION[direction] }],
        }}
      />
    </Frame>
  );
}

/** A warning sign: a ring with a bar and a dot. Always used beside words. */
export function WarningIcon({ label, tone }: IconProps) {
  const colour = useTone(tone ?? 'error');
  return (
    <Frame label={label}>
      <View
        style={{
          width: 20,
          height: 20,
          borderRadius: 10,
          borderWidth: STROKE,
          borderColor: colour,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View style={{ width: 2, height: 7, backgroundColor: colour }} />
        <View style={{ width: 2, height: 2, marginTop: 1, backgroundColor: colour }} />
      </View>
    </Frame>
  );
}
