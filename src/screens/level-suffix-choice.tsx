import { Pressable, View } from 'react-native';

import { AppText } from '@/shared/components/app-text';
import { shape, space, usePalette } from '@/shared/theme';

type Suffix = '' | 'A' | 'B';

const CHOICES: readonly { value: Suffix; label: string }[] = [
  { value: '', label: 'None' },
  { value: 'A', label: 'A' },
  { value: 'B', label: 'B' },
];

/** none, A or B for a level from 1 to 21 (split levels). */
export function LevelSuffixChoice({ value, onChange }: { value: Suffix; onChange: (value: Suffix) => void }) {
  const palette = usePalette();
  return (
    <View testID="level-suffix" accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: space.s2 }}>
      {CHOICES.map((choice) => {
        const checked = choice.value === value;
        return (
          <Pressable
            key={choice.label}
            accessibilityRole="radio"
            accessibilityLabel={choice.label}
            accessibilityState={{ checked }}
            onPress={() => onChange(choice.value)}
            style={{
              flexGrow: 1,
              flexShrink: 1,
              minHeight: shape.minTouch,
              minWidth: shape.minTouch,
              paddingHorizontal: space.s2,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: shape.radiusSmall,
              borderWidth: checked ? shape.focusRingWidth : shape.borderWidth,
              borderColor: checked ? palette.accent : palette.controlBorder,
              backgroundColor: palette.surface,
            }}
          >
            <AppText variant="label" tone={checked ? 'accent' : 'text'}>
              {choice.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
