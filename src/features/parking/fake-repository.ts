import { LEVEL_MAX, LOT_MAX, MAX_PHOTOS } from '@/shared/constants';
import { AppError } from '@/shared/errors';
import type { FakeData } from '@/shared/fake-data';

import type { Parking, ParkingListRow, ParkingRepository } from './types';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function newestFirst(a: Parking, b: Parking): number {
  if (a.parkedOn !== b.parkedOn) return a.parkedOn < b.parkedOn ? 1 : -1;
  if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? 1 : -1;
  return 0;
}

/** An in-memory ParkingRepository that follows the same rules as the SQLite one. */
export function createFakeParkingRepository(data: FakeData): ParkingRepository {
  function check(parking: Parking): void {
    const level = parking.level;
    const lot = parking.lotNumber;
    if (level !== level.trim() || level.length < 1 || level.length > LEVEL_MAX) {
      throw new AppError('E_VALIDATION', { field: 'level' });
    }
    if (lot !== lot.trim() || lot.length < 1 || lot.length > LOT_MAX) {
      throw new AppError('E_VALIDATION', { field: 'lot' });
    }
    if (!DATE_PATTERN.test(parking.parkedOn)) throw new AppError('E_VALIDATION', { field: 'date' });
    if (!data.buildings.some((building) => building.id === parking.buildingId)) {
      throw new AppError('E_VALIDATION', { field: 'building' });
    }
    if (parking.zoneId !== null) {
      const zone = data.zones.find((candidate) => candidate.id === parking.zoneId);
      if (!zone || zone.buildingId !== parking.buildingId) {
        throw new AppError('E_VALIDATION', { field: 'zone' });
      }
    }
  }

  /** The rules of the table: 3 rows at most, a date, and a file name no other row uses. */
  function checkPhotos(
    parkingId: string,
    added: readonly { fileName: string; addedOn: string }[],
    kept: readonly { fileName: string }[],
  ): void {
    const others = new Set(data.photos.filter((photo) => photo.parkingId !== parkingId).map((photo) => photo.fileName));
    const names = new Set<string>();
    for (const photo of [...kept, ...added]) {
      if (others.has(photo.fileName) || names.has(photo.fileName)) throw new AppError('E_VALIDATION');
      names.add(photo.fileName);
    }
    if (kept.length + added.length > MAX_PHOTOS) throw new AppError('E_PHOTO_LIMIT');
    for (const photo of added) {
      if (!DATE_PATTERN.test(photo.addedOn)) throw new AppError('E_VALIDATION');
    }
  }

  /** Replaces the photo rows of one parking with positions 1, 2, 3. */
  function writePhotos(parkingId: string, rows: readonly { fileName: string; addedOn: string }[]): void {
    data.photos = data.photos.filter((photo) => photo.parkingId !== parkingId);
    rows.forEach((row, index) => {
      data.photos.push({ parkingId, position: index + 1, fileName: row.fileName, addedOn: row.addedOn });
    });
  }

  return {
    async insert(parking, photos = []) {
      check(parking);
      checkPhotos(parking.id, photos, []);
      data.parkings.push({ ...parking });
      writePhotos(parking.id, photos);
    },

    async update(parking, changes = { add: [], remove: [] }) {
      const index = data.parkings.findIndex((candidate) => candidate.id === parking.id);
      if (index === -1) throw new AppError('E_NOT_FOUND');
      check(parking);
      const kept = data.photos
        .filter((photo) => photo.parkingId === parking.id && !changes.remove.includes(photo.fileName))
        .sort((a, b) => a.position - b.position);
      checkPhotos(parking.id, changes.add, kept);
      const stored = data.parkings[index];
      data.parkings[index] = { ...parking, createdAt: stored?.createdAt ?? parking.createdAt };
      if (changes.add.length > 0 || changes.remove.length > 0) {
        writePhotos(parking.id, [...kept, ...changes.add]);
      }
    },

    async get(id) {
      const found = data.parkings.find((parking) => parking.id === id);
      return found ? { ...found } : null;
    },

    async delete(id) {
      const index = data.parkings.findIndex((parking) => parking.id === id);
      if (index === -1) throw new AppError('E_NOT_FOUND');
      data.parkings.splice(index, 1);
      data.photos = data.photos.filter((photo) => photo.parkingId !== id);
    },

    async list() {
      return [...data.parkings].sort(newestFirst).map((parking): ParkingListRow => {
        const building = data.buildings.find((candidate) => candidate.id === parking.buildingId);
        const zone = data.zones.find((candidate) => candidate.id === parking.zoneId);
        return { ...parking, buildingName: building?.name ?? '', zoneName: zone?.name ?? null };
      });
    },

    async recentLevels(buildingId, limit) {
      const levels: string[] = [];
      for (const parking of [...data.parkings].sort(newestFirst)) {
        if (parking.buildingId === buildingId && !levels.includes(parking.level)) {
          levels.push(parking.level);
        }
      }
      return levels.slice(0, limit);
    },
  };
}
