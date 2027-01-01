import { usePreventRemove, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, BackHandler, ScrollView, View, useWindowDimensions } from 'react-native';

import type { Building, Zone } from '@/features/buildings';
import {
  allowsSuffix,
  buildLevelOptions,
  formatLevel,
  levelValueOf,
  parseLevelValue,
  type LevelChoice,
  type LevelOption,
  type Parking,
} from '@/features/parking';
import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { confirmAction } from '@/shared/components/confirm';
import { CloseIcon } from '@/shared/components/icons';
import { FieldTrigger } from '@/shared/components/field-trigger';
import { ScreenContainer } from '@/shared/components/screen-container';
import { FieldError, TextField } from '@/shared/components/text-field';
import { usePhotoDraft } from '@/features/photos';
import { useChips, type LevelChip } from '@/features/trends';
import { AppError, messageForError } from '@/shared/errors';
import { useServices } from '@/shared/services';
import { STACK_FONT_SCALE, STACK_WIDTH, space, usePalette } from '@/shared/theme';

import { BuildingSheet } from './building-sheet';
import { DateRow } from './date-row';
import { LevelChips } from './level-chips';
import { LevelSheet } from './level-sheet';
import { ZoneSheet } from './zone-sheet';
import { LevelSuffixChoice } from './level-suffix-choice';
import { PhotoSection } from './photo-section';
import { PhotoViewer } from './photo-viewer';

type FieldName = 'building' | 'zone' | 'level' | 'lot' | 'date';
type FieldErrors = Partial<Record<FieldName, string>>;
type Open = 'none' | 'building' | 'zone' | 'level';

interface FormValues {
  buildingId: string | null;
  zoneId: string | null;
  level: LevelChoice | null;
  lot: string;
  date: string;
}

interface ParkingFormProps {
  /** The saved parking when editing, or null for a new one. */
  parking: Parking | null;
  /** The building of the saved parking, when editing. */
  initialBuilding: Building | null;
}

function isFieldName(field: string | null): field is FieldName {
  return field === 'building' || field === 'zone' || field === 'level' || field === 'lot' || field === 'date';
}

const FIELD_ORDER: readonly FieldName[] = ['building', 'zone', 'level', 'lot', 'date'];

/** The problems of an error that belong to a field on this form. */
function fieldProblems(error: AppError): { field: FieldName; message: string }[] {
  const all = error.problems.length > 0 ? error.problems : [{ field: error.field ?? '', message: error.message }];
  return all.flatMap((problem) => (isFieldName(problem.field) ? [{ field: problem.field, message: problem.message }] : []));
}

export function ParkingForm({ parking, initialBuilding }: ParkingFormProps) {
  const services = useServices();
  const router = useRouter();
  const palette = usePalette();
  const { fontScale, width } = useWindowDimensions();
  const today = services.parking.defaultDate();

  const [initial] = useState<FormValues>(() => ({
    buildingId: parking?.buildingId ?? null,
    zoneId: parking?.zoneId ?? null,
    level: parking ? parseLevelValue(parking.level) : null,
    lot: parking?.lotNumber ?? '',
    date: parking?.parkedOn ?? today,
  }));
  const [values, setValues] = useState<FormValues>(initial);
  const chips = useChips(values.buildingId);
  const draft = usePhotoDraft(services.photos, parking?.id ?? null);
  const [viewing, setViewing] = useState<{ uri: string; position: number; total: number } | null>(null);
  const [building, setBuilding] = useState<Building | null>(initialBuilding);
  const [fetchedOptions, setFetchedOptions] = useState<{ buildingId: string; options: LevelOption[] } | null>(null);
  const [open, setOpen] = useState<Open>('none');
  const [addFirstZone, setAddFirstZone] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [leaving, setLeaving] = useState<'no' | 'back' | 'repeat'>('no');
  const wentBack = useRef(false);

  const dirty = JSON.stringify(values) !== JSON.stringify(initial) || draft.dirty;

  usePreventRemove(dirty && leaving === 'no', ({ repeat }) => {
    askToDiscard(() => {
      setLeaving('repeat');
      repeat();
    });
  });

  // On Android 14 the hardware back key left the app without reaching usePreventRemove, so the form answers it.
  // A sheet or the photo viewer closes first, and with nothing to lose the navigator goes back as before.
  const sheetOpen = open !== 'none' || viewing !== null;
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!dirty || leaving !== 'no' || sheetOpen) return false;
      askToDiscard(() => setLeaving('back'));
      return true;
    });
    return () => subscription.remove();
  });

  useEffect(() => {
    if (leaving === 'back' && !wentBack.current) {
      wentBack.current = true;
      router.back();
    }
  }, [leaving, router]);

  useEffect(() => {
    let current = true;
    const id = values.buildingId;
    if (id !== null) {
      void services.parking.levelOptions(id).then((options) => {
        if (current) setFetchedOptions({ buildingId: id, options });
      });
    }
    return () => {
      current = false;
    };
  }, [services.parking, values.buildingId]);

  function askToDiscard(onDiscard: () => void) {
    confirmAction({
      title: 'Discard changes?',
      message: 'Your changes are not saved.',
      confirmLabel: 'Discard',
      cancelLabel: 'Keep editing',
      onConfirm: onDiscard,
    });
  }

  function close() {
    if (dirty) askToDiscard(() => setLeaving('back'));
    else setLeaving('back');
  }

  function patch(change: Partial<FormValues>, clear: FieldName[] = []) {
    setValues((current) => ({ ...current, ...change }));
    setErrors((current) => {
      const next = { ...current };
      for (const field of clear) delete next[field];
      return next;
    });
    setFormError(null);
  }

  async function reloadBuilding(id: string | null) {
    if (id === null) {
      setBuilding(null);
      return;
    }
    const fresh = await services.buildings.getBuilding(id);
    setBuilding(fresh);
    if (fresh === null) {
      patch({ buildingId: null, zoneId: null, level: null, lot: '' });
    } else if (values.zoneId !== null && !fresh.zones.some((zone) => zone.id === values.zoneId)) {
      patch({ zoneId: null });
    }
  }

  function selectBuilding(next: Building) {
    setBuilding(next);
    if (next.id !== values.buildingId) {
      patch({ buildingId: next.id, zoneId: null, level: null, lot: '' }, ['building', 'zone', 'level', 'lot']);
    }
    setOpen('none');
  }

  function selectZone(zone: Zone) {
    patch({ zoneId: zone.id }, ['zone']);
    setOpen('none');
    void reloadBuilding(values.buildingId);
  }

  /** A chip sets zone and level through the same state as the dropdowns. The lot is never touched. */
  function applyChip(chip: LevelChip) {
    patch({ zoneId: chip.zoneId, level: parseLevelValue(chip.level) }, ['zone', 'level']);
  }

  function selectLevel(option: LevelOption) {
    const choice: LevelChoice =
      option.group === 'other' ? { kind: 'other', text: '' } : parseLevelValue(option.value);
    patch({ level: choice }, ['level']);
    setOpen('none');
  }

  async function save() {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setErrors({});
    setFormError(null);
    const input = {
      buildingId: values.buildingId,
      zoneId: values.zoneId,
      level: levelValueOf(values.level),
      lotNumber: values.lot,
      parkedOn: values.date,
    };
    try {
      if (parking) await services.parking.updateParking(parking.id, input, draft.changes());
      else await services.parking.createParking(input, draft.changes());
      setLeaving('back');
    } catch (error) {
      const problems = error instanceof AppError ? fieldProblems(error) : [];
      if (problems.length > 0) {
        const next: FieldErrors = {};
        for (const problem of problems) next[problem.field] = problem.message;
        setErrors(next);
        // Several messages are shown at once, but only the first one in screen order is announced.
        const first = FIELD_ORDER.find((field) => next[field] !== undefined);
        if (first) AccessibilityInfo.announceForAccessibility(next[first] ?? '');
      } else {
        setFormError(messageForError(error));
      }
      savingRef.current = false;
      setSaving(false);
    }
  }

  function remove() {
    if (!parking) return;
    confirmAction({
      title: 'Delete this parking?',
      message: 'It is removed from this phone. This cannot be undone.',
      confirmLabel: 'Delete',
      onConfirm: () => {
        void services.parking
          .deleteParking(parking.id)
          .then(() => setLeaving('back'))
          .catch((error: unknown) => setFormError(messageForError(error)));
      },
    });
  }

  async function dataDeleted() {
    setOpen('none');
    setBuilding(null);
    setValues({ buildingId: null, zoneId: null, level: null, lot: '', date: values.date });
  }

  const levelOptions =
    values.buildingId !== null && fetchedOptions?.buildingId === values.buildingId
      ? fetchedOptions.options
      : buildLevelOptions([]);
  const stacked = fontScale > STACK_FONT_SCALE || width < STACK_WIDTH;
  const zone = building?.zones.find((candidate) => candidate.id === values.zoneId) ?? null;
  const levelLabel =
    values.level === null
      ? null
      : values.level.kind === 'other'
        ? values.level.text === ''
          ? 'Other'
          : values.level.text
        : formatLevel(levelValueOf(values.level));
  const suffixLevel = values.level?.kind === 'option' && allowsSuffix(values.level) ? values.level : null;
  const selectedOptionLabel =
    values.level === null ? null : values.level.kind === 'other' ? 'Other' : formatLevel(values.level.value);

  return (
    <ScreenContainer>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: space.s4,
          paddingTop: space.s2,
        }}
      >
        <View style={{ flexShrink: 1 }}>
          <AppText variant="title" accessibilityRole="header">
            {parking ? 'Edit parking' : 'Add parking'}
          </AppText>
        </View>
        <Button variant="plain" accessibilityLabel="Close" icon={<CloseIcon />} onPress={close} />
      </View>

      <ScrollView
        testID="form-scroll"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: space.s4, gap: space.s4 }}
      >
        <FieldTrigger
          label="Building"
          value={building?.name ?? null}
          placeholder="Choose building"
          error={errors.building}
          silentError
          onPress={() => setOpen('building')}
        />

        {building && building.zones.length > 0 ? (
          <FieldTrigger
            label="Zone"
            value={zone?.name ?? null}
            placeholder="Choose zone"
            error={errors.zone}
            silentError
            onPress={() => {
              setAddFirstZone(false);
              setOpen('zone');
            }}
          />
        ) : null}
        {building && building.zones.length === 0 ? (
          <View style={{ alignSelf: 'flex-start' }}>
            <Button
              variant="plain"
              label="Add zone"
              onPress={() => {
                setAddFirstZone(true);
                setOpen('zone');
              }}
            />
          </View>
        ) : null}

        <LevelChips chips={chips} onUse={applyChip} />

        <View
          testID="level-lot-row"
          style={{
            flexDirection: stacked ? 'column' : 'row',
            gap: space.s3,
            alignItems: stacked ? 'stretch' : 'flex-start',
          }}
        >
          <View style={{ flex: stacked ? undefined : 1, gap: space.s2 }}>
            <FieldTrigger
              label="Level"
              value={levelLabel}
              placeholder="Choose level"
              error={errors.level}
              silentError
              onPress={() => setOpen('level')}
            />
            {suffixLevel ? (
              <LevelSuffixChoice
                value={suffixLevel.suffix}
                onChange={(suffix) => patch({ level: { kind: 'option', value: suffixLevel.value, suffix } })}
              />
            ) : null}
          </View>
          <View style={{ flex: stacked ? undefined : 1 }}>
            <TextField
              testID="lot-field"
              label="Lot number"
              value={values.lot}
              error={errors.lot}
              silentError
              onChangeText={(lot) => patch({ lot }, ['lot'])}
            />
          </View>
        </View>

        {values.level?.kind === 'other' ? (
          <TextField
            label="Level on the sign"
            value={values.level.text}
            onChangeText={(text) => patch({ level: { kind: 'other', text } }, ['level'])}
          />
        ) : null}

        <DateRow
          date={values.date}
          today={today}
          error={errors.date}
          silentError
          onChange={(date) => patch({ date }, ['date'])}
        />

        <PhotoSection
          draft={draft}
          disabled={saving}
          onOpen={(item, position, total) => {
            if (item.uri !== null) setViewing({ uri: item.uri, position, total });
          }}
        />

        <FieldError message={formError} />
      </ScrollView>

      <View
        testID="form-footer"
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: space.s3,
          padding: space.s4,
          borderTopWidth: 1,
          borderTopColor: palette.divider,
        }}
      >
        {parking ? <Button variant="danger" label="Delete" onPress={remove} /> : null}
        <View style={{ flexGrow: 1 }}>
          <Button
            variant="primary"
            label={saving ? 'Saving' : 'Save'}
            accessibilityLabel={saving ? 'Saving' : 'Save'}
            disabled={saving}
            onPress={() => void save()}
          />
        </View>
      </View>

      {open === 'building' ? (
        <BuildingSheet
          selectedId={values.buildingId}
          onSelect={selectBuilding}
          onClose={() => setOpen('none')}
          onChanged={() => void reloadBuilding(values.buildingId)}
          onDataDeleted={() => void dataDeleted()}
        />
      ) : null}
      {open === 'zone' && building ? (
        <ZoneSheet
          building={building}
          selectedZoneId={values.zoneId}
          startAdding={addFirstZone}
          onSelect={selectZone}
          onClose={() => setOpen('none')}
          onChanged={() => void reloadBuilding(values.buildingId)}
        />
      ) : null}
      {viewing ? (
        <PhotoViewer
          uri={viewing.uri}
          position={viewing.position}
          total={viewing.total}
          onClose={() => setViewing(null)}
        />
      ) : null}
      {open === 'level' ? (
        <LevelSheet
          options={levelOptions}
          selectedLabel={selectedOptionLabel}
          onSelect={selectLevel}
          onClose={() => setOpen('none')}
        />
      ) : null}
    </ScreenContainer>
  );
}
