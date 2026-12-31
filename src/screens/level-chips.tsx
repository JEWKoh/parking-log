import { Pressable, View } from 'react-native';

import type { LevelChip } from '@/features/trends';
import { AppText } from '@/shared/components/app-text';
import { shape, space, usePalette } from '@/shared/theme';

import { levelText } from './trends-parts';

/** Up to 3 usual levels of the chosen building. A tap fills zone and level; nothing fills by itself. */
export function LevelChips({ chips, onUse }: { chips: readonly LevelChip[]; onUse(chip: LevelChip): void }) {
  const palette = usePalette();
  if (chips.length === 0) return null;
  return (
    <View style={{ gap: space.s2 }}>
      <AppText variant="caption" tone="textMuted">
        Usual here
      </AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s2 }}>
        {chips.map((chip) => {
          const text = levelText(chip);
          return (
            <Pressable
              key={`${chip.zoneId ?? ''}|${chip.level}`}
              testID="chip"
              accessibilityRole="button"
              accessibilityLabel={`Use ${text}`}
              onPress={() => onUse(chip)}
              style={({ pressed }) => ({
                minHeight: shape.minTouch,
                minWidth: shape.minTouch,
                paddingHorizontal: space.s4,
                justifyContent: 'center',
                borderRadius: shape.radius,
                borderWidth: shape.borderWidth,
                borderColor: palette.controlBorder,
                backgroundColor: pressed ? palette.divider : palette.surface,
              })}
            >
              <AppText>{text}</AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
