import { useEffect, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';

import type { Building, BuildingSearchResult } from '@/features/buildings';
import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { confirmAction } from '@/shared/components/confirm';
import { HomeIcon, CheckIcon } from '@/shared/components/icons';
import { Sheet } from '@/shared/components/sheet';
import { FieldError, TextField } from '@/shared/components/text-field';
import { POLICY_URL } from '@/shared/constants';
import { AppError, messageForError } from '@/shared/errors';
import { useServices } from '@/shared/services';
import { shape, space, usePalette } from '@/shared/theme';

interface BuildingSheetProps {
  selectedId: string | null;
  onSelect: (building: Building) => void;
  onClose: () => void;
  /** A building was renamed, deleted or its Home mark changed. */
  onChanged: () => void;
  onDataDeleted: () => void;
}

interface Loaded {
  all: Building[];
  search: BuildingSearchResult;
}

export function BuildingSheet({ selectedId, onSelect, onClose, onChanged, onDataDeleted }: BuildingSheetProps) {
  const { buildings, deleteAllData } = useServices();
  const palette = usePalette();
  const [filter, setFilter] = useState('');
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [pickingHome, setPickingHome] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  const [version, setVersion] = useState(0);

  useEffect(() => {
    let current = true;
    Promise.all([buildings.listBuildings(), buildings.searchBuildings(filter)]).then(
      ([all, search]) => {
        if (!current) return;
        setFailed(false);
        setLoaded({ all, search });
      },
      () => {
        if (current) setFailed(true);
      },
    );
    return () => {
      current = false;
    };
  }, [buildings, filter, version]);

  function refresh() {
    setFailed(false);
    setVersion((value) => value + 1);
  }

  async function attempt(work: () => Promise<void>): Promise<boolean> {
    try {
      await work();
      setMessage(null);
      return true;
    } catch (error) {
      setMessage(messageForError(error));
      return false;
    }
  }

  function changed() {
    refresh();
    onChanged();
  }

  async function addOffered(name: string) {
    await attempt(async () => {
      if (pickingHome) {
        await buildings.addBuildingAsHome(name);
        setPickingHome(false);
        setFilter('');
        changed();
      } else {
        onSelect(await buildings.addBuilding(name));
      }
    });
  }

  async function chooseRow(building: Building) {
    if (!pickingHome) {
      onSelect(building);
      return;
    }
    if (await attempt(() => buildings.setHome(building.id))) {
      setPickingHome(false);
      changed();
    }
  }

  function deleteBuilding(building: Building) {
    if (building.lastUsedAt !== null) {
      setMessage(messageForError(new AppError('E_IN_USE')));
      return;
    }
    confirmAction({
      title: `Delete ${building.name}?`,
      message: 'Its zones are deleted too. This cannot be undone.',
      confirmLabel: 'Delete',
      onConfirm: () => {
        void attempt(() => buildings.deleteBuilding(building.id)).then((done) => {
          if (done) {
            setEditingId(null);
            changed();
          }
        });
      },
    });
  }

  function confirmDeleteAll() {
    confirmAction({
      title: 'Delete all my data?',
      message:
        'This deletes every parking, building and zone on this phone. It cannot be undone. ' +
        "A copy in your phone's backup is replaced by the phone's next backup.",
      confirmLabel: 'Delete everything',
      onConfirm: () => {
        void attempt(deleteAllData).then((done) => {
          if (done) onDataDeleted();
        });
      },
    });
  }

  const data = failed ? null : loaded;
  const all = data?.all ?? [];
  const search = data?.search ?? { buildings: [], addOffer: null };
  const home = all.find((building) => building.isHome) ?? null;
  const showHome = home !== null && search.buildings.some((building) => building.id === home.id);
  const others = search.buildings.filter((building) => !building.isHome);

  return (
    <Sheet title="Building" onClose={onClose} contentTestID="building-list">
      <TextField label="Filter buildings" value={filter} onChangeText={setFilter} />
      <FieldError message={message} />

      {failed ? (
        <View style={{ gap: space.s3 }}>
          <View accessible accessibilityRole="alert">
            <AppText tone="error">Could not load your buildings.</AppText>
          </View>
          <Button label="Try again" onPress={refresh} />
        </View>
      ) : null}
      {data === null && !failed ? <Skeleton /> : null}

      {data !== null && home === null && filter.trim() === '' ? (
        <View testID="building-row" style={{ gap: space.s1 }}>
          <RowButton
            label="Set home"
            selected={pickingHome}
            onPress={() => setPickingHome((value) => !value)}
            icon={<HomeIcon />}
          />
          {pickingHome ? (
            <AppText variant="caption" tone="textMuted">
              Tap a building to make it Home, or type a name below to add one.
            </AppText>
          ) : null}
        </View>
      ) : null}

      {showHome && home ? (
        <BuildingRow
          building={home}
          selected={home.id === selectedId}
          editing={editingId === home.id}
          renaming={renaming === home.id}
          onChoose={() => void chooseRow(home)}
          onToggleEdit={() => setEditingId(editingId === home.id ? null : home.id)}
          onStartRename={() => setRenaming(home.id)}
          onRename={async (name) => {
            const done = await attempt(() => buildings.renameBuilding(home.id, name));
            if (done) {
              setRenaming(null);
              changed();
            }
          }}
          onToggleHome={async () => {
            if (await attempt(() => buildings.removeHome(home.id))) changed();
          }}
          onDelete={() => deleteBuilding(home)}
        />
      ) : null}

      {others.map((building) => (
        <BuildingRow
          key={building.id}
          building={building}
          selected={building.id === selectedId}
          editing={editingId === building.id}
          renaming={renaming === building.id}
          onChoose={() => void chooseRow(building)}
          onToggleEdit={() => setEditingId(editingId === building.id ? null : building.id)}
          onStartRename={() => setRenaming(building.id)}
          onRename={async (name) => {
            const done = await attempt(() => buildings.renameBuilding(building.id, name));
            if (done) {
              setRenaming(null);
              changed();
            }
          }}
          onToggleHome={async () => {
            if (await attempt(() => buildings.setHome(building.id))) changed();
          }}
          onDelete={() => deleteBuilding(building)}
        />
      ))}

      {data !== null && all.length === 0 && filter.trim() === '' ? (
        <AppText tone="textMuted">Type a name to add your first building.</AppText>
      ) : null}

      {search.addOffer ? (
        <Button
          variant="primary"
          label={`Add ${search.addOffer}`}
          onPress={() => void addOffered(search.addOffer ?? '')}
        />
      ) : null}

      <View style={{ marginTop: space.s5, paddingTop: space.s4, borderTopWidth: shape.borderWidth, borderTopColor: palette.divider }}>
        <Button variant="danger" label="Delete all my data" onPress={confirmDeleteAll} />
      </View>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel="Privacy policy"
        onPress={() => {
          // No browser can mean a rejected promise. The list stays open and nothing else happens.
          Linking.openURL(POLICY_URL).catch(() => undefined);
        }}
        style={{ minHeight: shape.minTouch, justifyContent: 'center', alignItems: 'center', marginTop: space.s3 }}
      >
        <AppText variant="caption" tone="accent">
          Privacy policy
        </AppText>
      </Pressable>
    </Sheet>
  );
}

/** Plain placeholder rows without motion. */
function Skeleton() {
  const palette = usePalette();
  return (
    <View accessible accessibilityLabel="Loading" style={{ gap: space.s3 }}>
      {[0, 1, 2].map((key) => (
        <View
          key={key}
          style={{ height: shape.minTouch, borderRadius: shape.radiusSmall, backgroundColor: palette.divider }}
        />
      ))}
    </View>
  );
}

function RowButton({
  label,
  onPress,
  selected,
  icon,
}: {
  label: string;
  onPress: () => void;
  selected: boolean;
  icon?: React.ReactNode;
}) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => ({
        flexGrow: 1,
        flexShrink: 1,
        minHeight: shape.minTouch,
        minWidth: shape.minTouch,
        paddingVertical: space.s3,
        paddingHorizontal: space.s2,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.s3,
        opacity: pressed ? 0.8 : 1,
        borderBottomWidth: shape.borderWidth,
        borderBottomColor: palette.divider,
      })}
    >
      {icon}
      <View style={{ flexShrink: 1 }}>
        <AppText numberOfLines={2}>{label}</AppText>
      </View>
      {selected ? <CheckIcon /> : null}
    </Pressable>
  );
}

interface BuildingRowProps {
  building: Building;
  selected: boolean;
  editing: boolean;
  renaming: boolean;
  onChoose: () => void;
  onToggleEdit: () => void;
  onStartRename: () => void;
  onRename: (name: string) => Promise<void>;
  onToggleHome: () => Promise<void>;
  onDelete: () => void;
}

function BuildingRow(props: BuildingRowProps) {
  const { building, selected, editing, renaming } = props;
  const [draft, setDraft] = useState(building.name);
  return (
    <View testID="building-row" style={{ gap: space.s2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={building.isHome ? `${building.name}, Home` : building.name}
          accessibilityState={{ selected }}
          onPress={props.onChoose}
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
          {building.isHome ? <HomeIcon label="Home" tone="accent" /> : null}
          <View style={{ flexShrink: 1 }}>
            <AppText numberOfLines={2}>{building.name}</AppText>
          </View>
          {selected ? <CheckIcon /> : null}
        </Pressable>
        <Button
          variant="plain"
          label="Edit"
          accessibilityLabel={`Edit ${building.name}`}
          onPress={props.onToggleEdit}
        />
      </View>
      {editing ? (
        <View style={{ gap: space.s2, paddingLeft: space.s2 }}>
          {renaming ? (
            <>
              <TextField label="Building name" value={draft} onChangeText={setDraft} />
              <Button label="Save name" variant="primary" onPress={() => void props.onRename(draft)} />
            </>
          ) : (
            <Button label="Rename" onPress={props.onStartRename} />
          )}
          <Button
            label={building.isHome ? 'Remove Home' : 'Set as Home'}
            onPress={() => void props.onToggleHome()}
          />
          <Button label="Delete" variant="danger" onPress={props.onDelete} />
        </View>
      ) : null}
    </View>
  );
}
