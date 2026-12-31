import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { AppText } from '@/shared/components/app-text';
import { shape, space, usePalette } from '@/shared/theme';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'plain';

interface ButtonProps {
  /** Visible text. Also the spoken label unless accessibilityLabel is given. */
  label?: string;
  accessibilityLabel?: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  /** Icon drawn before the label, or alone for an icon button. */
  icon?: ReactNode;
  testID?: string;
}

/** A button of at least 48 by 48 dp with a role, a label and a disabled state. */
export function Button({
  label,
  accessibilityLabel,
  onPress,
  variant = 'secondary',
  disabled = false,
  icon,
  testID,
}: ButtonProps) {
  const palette = usePalette();
  const spoken = accessibilityLabel ?? label;
  const filled = variant === 'primary';
  const background = disabled
    ? palette.divider
    : filled
      ? palette.accent
      : palette.surface;
  const border = disabled
    ? palette.divider
    : variant === 'danger'
      ? palette.error
      : variant === 'plain'
        ? palette.surface
        : filled
          ? palette.accent
          : palette.controlBorder;
  const tone = filled && !disabled ? 'onAccent' : variant === 'danger' ? 'error' : 'accent';

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={spoken}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={space.s1}
      style={({ pressed }) => [
        {
          minHeight: shape.minTouch,
          minWidth: shape.minTouch,
          paddingHorizontal: space.s4,
          paddingVertical: space.s2,
          borderRadius: shape.radius,
          borderWidth: shape.borderWidth,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: background,
          borderColor: border,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s2 }}>
        {icon}
        {label ? (
          <View style={{ flexShrink: 1 }}>
            <AppText variant="label" tone={disabled ? 'textMuted' : tone}>
              {label}
            </AppText>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}
