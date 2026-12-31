import { LEVEL_MAX, LOT_MAX } from '@/shared/constants';
import { AppError } from '@/shared/errors';
import type { FakeData } from '@/shared/fake-data';

import type { Parking, ParkingListItem, ParkingRepository } from './types';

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

  return {
    async insert(parking) {
      check(parking);
      data.parkings.push({ ...parking });
    },

    async update(parking) {
      const index = data.parkings.findIndex((candidate) => candidate.id === parking.id);
      if (index === -1) throw new AppError('E_NOT_FOUND');
      check(parking);
      const stored = data.parkings[index];
      data.parkings[index] = { ...parking, createdAt: stored?.createdAt ?? parking.createdAt };
    },

    async get(id) {
      const found = data.parkings.find((parking) => parking.id === id);
      return found ? { ...found } : null;
    },

    async delete(id) {
      const index = data.parkings.findIndex((parking) => parking.id === id);
      if (index === -1) throw new AppError('E_NOT_FOUND');
      data.parkings.splice(index, 1);
    },

    async list() {
      return [...data.parkings].sort(newestFirst).map((parking): ParkingListItem => {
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
