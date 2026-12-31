import { Pressable, View } from 'react-native';

import type { LevelOption } from '@/features/parking';
import { AppText } from '@/shared/components/app-text';
import { CheckIcon } from '@/shared/components/icons';
import { Sheet } from '@/shared/components/sheet';
import { shape, space, usePalette } from '@/shared/theme';

interface LevelSheetProps {
  options: readonly LevelOption[];
  /** The label of the chosen option, or null. */
  selectedLabel: string | null;
  onSelect: (option: LevelOption) => void;
  onClose: () => void;
}

export function LevelSheet({ options, selectedLabel, onSelect, onClose }: LevelSheetProps) {
  const palette = usePalette();
  return (
    <Sheet title="Level" onClose={onClose} contentTestID="level-list">
      {options.map((option, index) => (
        <Pressable
          key={`${option.group}-${option.value}-${index}`}
          testID="level-option"
          accessibilityRole="button"
          accessibilityLabel={option.label}
          accessibilityState={{ selected: option.label === selectedLabel }}
          onPress={() => onSelect(option)}
          style={({ pressed }) => ({
            minHeight: shape.minTouch,
            minWidth: shape.minTouch,
            paddingVertical: space.s3,
            paddingHorizontal: space.s2,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            opacity: pressed ? 0.8 : 1,
            borderBottomWidth: shape.borderWidth,
            borderBottomColor: palette.divider,
          })}
        >
          <View style={{ flexShrink: 1 }}>
            <AppText>{option.label}</AppText>
          </View>
          {option.label === selectedLabel ? <CheckIcon /> : null}
        </Pressable>
      ))}
    </Sheet>
  );
}
