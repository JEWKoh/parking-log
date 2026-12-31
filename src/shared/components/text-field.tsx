import { TextInput, View, type TextInputProps } from 'react-native';

import { AppText } from '@/shared/components/app-text';
import { WarningIcon } from '@/shared/components/icons';
import { shape, space, type, usePalette } from '@/shared/theme';

interface TextFieldProps
  extends Pick<TextInputProps, 'value' | 'onChangeText' | 'placeholder' | 'autoFocus' | 'returnKeyType' | 'onSubmitEditing' | 'autoCapitalize'> {
  /** Always visible above the field. Also the spoken label. */
  label: string;
  error?: string | null;
  /** True when the screen announces the message itself, so the field stays quiet. */
  silentError?: boolean;
  testID?: string;
}

/** A text field with a visible label and its error message beside it. */
export function TextField({ label, error, silentError, testID, ...input }: TextFieldProps) {
  const palette = usePalette();
  return (
    <View testID={testID} style={{ gap: space.s1, flexShrink: 1 }}>
      <AppText variant="label" tone="textMuted">
        {label}
      </AppText>
      <TextInput
        {...input}
        accessibilityLabel={label}
        placeholderTextColor={palette.textMuted}
        style={{
          minHeight: shape.minTouch,
          minWidth: shape.minTouch,
          paddingHorizontal: space.s3,
          borderWidth: shape.borderWidth,
          borderRadius: shape.radiusSmall,
          borderColor: error ? palette.error : palette.controlBorder,
          backgroundColor: palette.surface,
          color: palette.text,
          fontSize: type.body.fontSize,
        }}
      />
      <FieldError message={error} silent={silentError} />
    </View>
  );
}

/** A message with a warning icon, announced as an alert. State is never shown by colour alone. */
export function FieldError({ message, silent = false }: { message?: string | null; silent?: boolean }) {
  if (!message) return null;
  return (
    <View
      accessible
      accessibilityRole="alert"
      accessibilityLiveRegion={silent ? 'none' : 'polite'}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.s2 }}
    >
      <WarningIcon />
      <View style={{ flexShrink: 1 }}>
        <AppText variant="caption" tone="error">
          {message}
        </AppText>
      </View>
    </View>
  );
}
