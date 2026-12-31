import { useState } from 'react';
import { Pressable, View } from 'react-native';

import type { Building, Zone } from '@/features/buildings';
import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { confirmAction } from '@/shared/components/confirm';
import { CheckIcon } from '@/shared/components/icons';
import { Sheet } from '@/shared/components/sheet';
import { FieldError, TextField } from '@/shared/components/text-field';
import { messageForError } from '@/shared/errors';
import { useServices } from '@/shared/services';
import { shape, space, usePalette } from '@/shared/theme';

interface ZoneSheetProps {
  building: Building;
  selectedZoneId: string | null;
  /** Open with the "new zone" field showing, for a building without zones. */
  startAdding: boolean;
  onSelect: (zone: Zone) => void;
  onClose: () => void;
  /** A zone was renamed or deleted. */
  onChanged: () => void;
}

export function ZoneSheet({ building, selectedZoneId, startAdding, onSelect, onClose, onChanged }: ZoneSheetProps) {
  const { buildings } = useServices();
  const palette = usePalette();
  const [adding, setAdding] = useState(startAdding);
  const [newName, setNewName] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  async function attempt(work: () => Promise<void>): Promise<void> {
    try {
      await work();
      setMessage(null);
    } catch (error) {
      setMessage(messageForError(error));
    }
  }

  function askToDelete(zone: Zone) {
    confirmAction({
      title: `Delete ${zone.name}?`,
      message: 'This cannot be undone.',
      confirmLabel: 'Delete',
      onConfirm: () =>
        void attempt(async () => {
          await buildings.deleteZone(zone.id);
          onChanged();
        }),
    });
  }

  return (
    <Sheet title="Zone" onClose={onClose} contentTestID="zone-list">
      <FieldError message={message} />

      {building.zones.map((zone) => (
        <View key={zone.id} testID="zone-row" style={{ gap: space.s2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={zone.name}
              accessibilityState={{ selected: zone.id === selectedZoneId }}
              onPress={() => onSelect(zone)}
              style={{
                flexGrow: 1,
                flexShrink: 1,
                minHeight: shape.minTouch,
                minWidth: shape.minTouch,
                paddingVertical: space.s3,
                paddingHorizontal: space.s2,
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.s3,
              }}
            >
              <View style={{ flexShrink: 1 }}>
                <AppText numberOfLines={2}>{zone.name}</AppText>
              </View>
              {zone.id === selectedZoneId ? <CheckIcon /> : null}
            </Pressable>
            <Button
              variant="plain"
              label="Rename"
              accessibilityLabel={`Rename ${zone.name}`}
              onPress={() => {
                setRenamingId(zone.id);
                setDraft(zone.name);
              }}
            />
            <Button
              variant="plain"
              label="Delete"
              accessibilityLabel={`Delete ${zone.name}`}
              onPress={() => askToDelete(zone)}
            />
          </View>
          {renamingId === zone.id ? (
            <View style={{ gap: space.s2, paddingLeft: space.s2 }}>
              <TextField label="Zone name" value={draft} onChangeText={setDraft} />
              <Button
                variant="primary"
                label="Save zone name"
                onPress={() =>
                  void attempt(async () => {
                    await buildings.renameZone(zone.id, draft);
                    setRenamingId(null);
                    onChanged();
                  })
                }
              />
            </View>
          ) : null}
        </View>
      ))}

      <View testID="zone-row" style={{ gap: space.s2 }}>
        {building.zones.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add zone"
            onPress={() => setAdding((value) => !value)}
            style={{
              minHeight: shape.minTouch,
              minWidth: shape.minTouch,
              paddingVertical: space.s3,
              paddingHorizontal: space.s2,
              justifyContent: 'center',
              borderTopWidth: shape.borderWidth,
              borderTopColor: palette.divider,
            }}
          >
            <AppText tone="accent">Add zone</AppText>
          </Pressable>
        ) : null}
        {adding || building.zones.length === 0 ? (
          <View style={{ gap: space.s2 }}>
            <TextField label="New zone name" value={newName} onChangeText={setNewName} />
            <Button
              variant="primary"
              label="Save new zone"
              onPress={() =>
                void attempt(async () => {
                  const zone = await buildings.addZone(building.id, newName);
                  setNewName('');
                  onChanged();
                  onSelect(zone);
                })
              }
            />
          </View>
        ) : null}
      </View>
    </Sheet>
  );
}
