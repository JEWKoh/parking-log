import { Pressable, View } from 'react-native';

import { AppText } from '@/shared/components/app-text';
import { ChevronIcon } from '@/shared/components/icons';
import { FieldError } from '@/shared/components/text-field';
import { shape, space, usePalette } from '@/shared/theme';

interface FieldTriggerProps {
  /** Visible label above the field. */
  label: string;
  /** The chosen value, or null while nothing is chosen. */
  value: string | null;
  placeholder: string;
  onPress: () => void;
  error?: string | null;
  /** True when the screen announces the message itself. */
  silentError?: boolean;
  testID?: string;
}

/** The closed state of a dropdown. Its spoken label is "Label" or "Label, value". */
export function FieldTrigger({ label, value, placeholder, onPress, error, silentError, testID }: FieldTriggerProps) {
  const palette = usePalette();
  return (
    <View style={{ gap: space.s1, flexShrink: 1 }}>
      <AppText variant="label" tone="textMuted">
        {label}
      </AppText>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={value ? `${label}, ${value}` : label}
        onPress={onPress}
        style={({ pressed }) => ({
          minHeight: shape.minTouch,
          minWidth: shape.minTouch,
          paddingHorizontal: space.s3,
          paddingVertical: space.s2,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: space.s2,
          borderWidth: shape.borderWidth,
          borderRadius: shape.radiusSmall,
          borderColor: error ? palette.error : palette.controlBorder,
          backgroundColor: palette.surface,
          opacity: pressed ? 0.8 : 1,
        })}
      >
        <View style={{ flexShrink: 1 }}>
          <AppText tone={value ? 'text' : 'textMuted'}>{value ?? placeholder}</AppText>
        </View>
        <ChevronIcon direction="down" />
      </Pressable>
      <FieldError message={error} silent={silentError} />
    </View>
  );
}
