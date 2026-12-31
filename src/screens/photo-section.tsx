import { Image, Pressable, View } from 'react-native';

import type { PhotoDraft, PhotoDraftItem } from '@/features/photos';
import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { confirmAction } from '@/shared/components/confirm';
import { FieldError } from '@/shared/components/text-field';
import { MAX_PHOTOS } from '@/shared/constants';
import { shape, space, usePalette } from '@/shared/theme';

export const PHOTO_NOTE = 'Kept in the app for 30 days. Photos you take are also saved to your gallery.';

interface PhotoSectionProps {
  draft: PhotoDraft;
  /** Disables the photo buttons while the form is saving. */
  disabled: boolean;
  onOpen: (item: PhotoDraftItem, position: number, total: number) => void;
}

/** The "Photos" heading, the photos in one row, one pair of buttons, the messages and the note. */
export function PhotoSection({ draft, disabled, onOpen }: PhotoSectionProps) {
  const total = draft.items.length;
  const stopped = disabled || draft.busy;

  function askToRemove(item: PhotoDraftItem) {
    confirmAction({
      title: 'Remove this photo?',
      message: 'It is deleted from this app. Your gallery copy stays.',
      confirmLabel: 'Remove',
      onConfirm: () => draft.remove(item.key),
    });
  }

  return (
    <View style={{ gap: space.s3 }}>
      <AppText variant="heading" accessibilityRole="header">
        Photos
      </AppText>
      {total > 0 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s3 }}>
          {draft.items.map((item, index) => (
            <FilledSlot
              key={item.key}
              item={item}
              position={index + 1}
              total={total}
              onOpen={() => onOpen(item, index + 1, total)}
              onRemove={() => askToRemove(item)}
            />
          ))}
        </View>
      ) : null}
      {total < MAX_PHOTOS ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s2 }}>
          <View style={{ flexGrow: 1, flexBasis: shape.photoSlot }}>
            <Button label="Take photo" disabled={stopped} onPress={draft.take} />
          </View>
          <View style={{ flexGrow: 1, flexBasis: shape.photoSlot }}>
            <Button label="Choose photo" disabled={stopped} onPress={draft.choose} />
          </View>
        </View>
      ) : null}
      {draft.notices.map((notice) =>
        notice.kind === 'gallery-not-saved' ? (
          <View key={notice.kind} accessible accessibilityLiveRegion="polite" accessibilityRole="text">
            <AppText variant="caption" tone="textMuted">
              {notice.message}
            </AppText>
          </View>
        ) : (
          <FieldError key={notice.kind} message={notice.message} />
        ),
      )}
      <AppText variant="caption" tone="textMuted">
        {PHOTO_NOTE}
      </AppText>
    </View>
  );
}

interface FilledSlotProps {
  item: PhotoDraftItem;
  position: number;
  total: number;
  onOpen: () => void;
  onRemove: () => void;
}

function FilledSlot({ item, position, total, onOpen, onRemove }: FilledSlotProps) {
  const palette = usePalette();
  const frame = {
    width: shape.photoSlot,
    height: shape.photoSlot,
    borderRadius: shape.radiusSmall,
    overflow: 'hidden' as const,
    backgroundColor: palette.divider,
  };
  return (
    <View style={{ width: shape.photoSlot, gap: space.s1 }}>
      {item.available && item.uri !== null ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Open photo ${position} of ${total}`}
          onPress={onOpen}
          style={({ pressed }) => [frame, { minHeight: shape.minTouch, minWidth: shape.minTouch, opacity: pressed ? 0.8 : 1 }]}
        >
          <Image source={{ uri: item.uri }} accessibilityIgnoresInvertColors style={{ width: '100%', height: '100%' }} resizeMode="cover" />
        </Pressable>
      ) : (
        <View
          accessible
          accessibilityLabel={`Photo ${position} not available`}
          style={[frame, { alignItems: 'center', justifyContent: 'center', padding: space.s1 }]}
        >
          <AppText variant="caption" tone="textMuted">
            Photo not available
          </AppText>
        </View>
      )}
      <Button
        variant="plain"
        label="Remove"
        accessibilityLabel={`Remove photo ${position}`}
        onPress={onRemove}
      />
    </View>
  );
}
