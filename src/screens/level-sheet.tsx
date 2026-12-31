import { Fragment } from 'react';
import { Pressable, View } from 'react-native';

import type { LevelGroup, LevelOption } from '@/features/parking';
import { AppText } from '@/shared/components/app-text';
import { CheckIcon } from '@/shared/components/icons';
import { Sheet } from '@/shared/components/sheet';
import { shape, space, usePalette } from '@/shared/theme';

const GROUP_HEADINGS: Record<LevelGroup, string> = {
  recent: 'Used here',
  'open-air': 'Open air',
  basement: 'Basement',
  floor: 'Levels',
  other: 'Other',
};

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
        <Fragment key={`${option.group}-${option.value}-${index}`}>
          {index === 0 || options[index - 1]?.group !== option.group ? (
            <View
              testID="level-heading"
              accessibilityRole="header"
              style={{ paddingTop: space.s3, paddingBottom: space.s1, paddingHorizontal: space.s2 }}
            >
              <AppText variant="label" tone="textMuted">
                {GROUP_HEADINGS[option.group]}
              </AppText>
            </View>
          ) : null}
          <Pressable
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
        </Fragment>
      ))}
    </Sheet>
  );
}
