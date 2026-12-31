import { isPhotoFileName } from '@/features/photos';
import { MAX_PHOTOS, RECENT_LEVELS } from '@/shared/constants';
import { toLocalDate } from '@/shared/date';
import { AppError, type FieldProblem } from '@/shared/errors';

import { buildLevelOptions, validateDate, validateLevel, validateLot } from './rules';
import type { PhotoChanges, PhotoRowInput } from '@/features/photos';
import type {
  Parking,
  ParkingInput,
  ParkingMonthGroup,
  ParkingService,
  ParkingServiceDeps,
} from './types';

export function createParkingService({
  repository,
  buildings,
  photos,
  photoStore,
  clock,
  newId,
}: ParkingServiceDeps): ParkingService {
  const today = () => toLocalDate(clock.now());

  /**
   * Checks every rule and returns the values to store. Throws AppError. Every problem is
   * collected, in check order, so the form can show them all at once.
   */
  async function validate(input: ParkingInput, storedDate: string | null) {
    const problems: FieldProblem[] = [];
    function check<T>(run: () => T): T | null {
      try {
        return run();
      } catch (error) {
        if (error instanceof AppError && error.field !== null) {
          problems.push({ field: error.field, message: error.message });
          return null;
        }
        throw error;
      }
    }
    function refuse(): never {
      const first = problems[0]!;
      throw new AppError('E_VALIDATION', { field: first.field, message: first.message, problems });
    }

    if (input.buildingId === null) problems.push({ field: 'building', message: 'Choose a building' });
    // Shape and length of every field first (SPEC.md 4.2), then the lookups and the zone rules.
    const level = check(() => validateLevel(input.level));
    const lotNumber = check(() => validateLot(input.lotNumber));
    const building = input.buildingId === null ? null : await buildings.getBuilding(input.buildingId);
    if (input.buildingId !== null && !building) {
      if (problems.length > 0) refuse();
      throw new AppError('E_NOT_FOUND', { field: 'building' });
    }

    if (building) {
      const zoneMissing =
        building.zones.length > 0
          ? input.zoneId === null || !building.zones.some((zone) => zone.id === input.zoneId)
          : input.zoneId !== null;
      if (zoneMissing) problems.push({ field: 'zone', message: 'Choose a zone' });
    }
    const parkedOn = check(() => validateDate(input.parkedOn, today(), storedDate));
    if (problems.length > 0) refuse();

    return {
      buildingId: building!.id,
      zoneId: input.zoneId,
      level: level!,
      lotNumber: lotNumber!,
      parkedOn: parkedOn!,
    };
  }

  const NO_PHOTOS: PhotoChanges = { add: [], remove: [] };

  /** Throws E_PHOTO_LIMIT when the kept and the new photos would be more than MAX_PHOTOS. */
  function checkPhotoLimit(kept: number, changes: PhotoChanges): void {
    if (kept + changes.add.length > MAX_PHOTOS) throw new AppError('E_PHOTO_LIMIT');
    if (changes.add.some((photo) => !isPhotoFileName(photo.fileName))) throw new AppError('E_VALIDATION');
  }

  /**
   * Writes the new files first, then calls the database write. When either fails the new files are
   * removed again and the error is passed on. The old record, rows and files stay.
   */
  async function withNewFiles<T>(changes: PhotoChanges, write: (rows: PhotoRowInput[]) => Promise<T>): Promise<T> {
    const written: string[] = [];
    try {
      for (const photo of changes.add) {
        written.push(photo.fileName);
        await photoStore.write(photo.fileName, photo.bytes);
      }
      return await write(changes.add.map((photo) => ({ fileName: photo.fileName, addedOn: today() })));
    } catch (error) {
      for (const fileName of written) await photoStore.remove(fileName).catch(() => undefined);
      throw error;
    }
  }

  /** Deletes files after the database no longer names them. A file that stays is cleaned up on the next start. */
  async function removeFiles(fileNames: readonly string[]): Promise<void> {
    for (const fileName of fileNames) await photoStore.remove(fileName).catch(() => undefined);
  }

  return {
    defaultDate: today,

    async createParking(input, changes = NO_PHOTOS) {
      const values = await validate(input, null);
      checkPhotoLimit(0, { ...changes, remove: [] });
      const parking: Parking = {
        id: newId(),
        ...values,
        createdAt: clock.now().toISOString(),
      };
      await withNewFiles(changes, (rows) => repository.insert(parking, rows));
      return parking;
    },

    async updateParking(id, input, changes = NO_PHOTOS) {
      const stored = await repository.get(id);
      if (!stored) throw new AppError('E_NOT_FOUND');
      const values = await validate(input, stored.parkedOn);
      const saved = (await photos.listForParking(id)).map((photo) => photo.fileName);
      const remove = changes.remove.filter((fileName) => saved.includes(fileName));
      checkPhotoLimit(saved.length - remove.length, changes);
      const parking: Parking = { id, ...values, createdAt: stored.createdAt };
      await withNewFiles(changes, (rows) => repository.update(parking, { add: rows, remove }));
      await removeFiles(remove);
      return parking;
    },

    async deleteParking(id) {
      const fileNames = (await photos.listForParking(id)).map((photo) => photo.fileName);
      await repository.delete(id);
      await removeFiles(fileNames);
    },

    async getParking(id) {
      return repository.get(id);
    },

    async listParkings() {
      const [rows, summaries] = await Promise.all([repository.list(), photos.summaryByParking()]);
      const summaryOf = new Map(summaries.map((summary) => [summary.parkingId, summary]));
      const items = rows.map((row) => {
        const summary = summaryOf.get(row.id);
        return { ...row, photoCount: summary?.count ?? 0, firstPhoto: summary?.firstFileName ?? null };
      });
      const groups: { month: string; items: typeof items }[] = [];
      for (const item of items) {
        const month = item.parkedOn.slice(0, 7);
        const last = groups.at(-1);
        if (last && last.month === month) last.items.push(item);
        else groups.push({ month, items: [item] });
      }
      return groups satisfies ParkingMonthGroup[];
    },

    async levelOptions(buildingId) {
      return buildLevelOptions(await repository.recentLevels(buildingId, RECENT_LEVELS));
    },
  };
}
