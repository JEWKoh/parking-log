import { RECENT_LEVELS } from '@/shared/constants';
import { toLocalDate } from '@/shared/date';
import { AppError } from '@/shared/errors';

import { buildLevelOptions, validateDate, validateLevel, validateLot } from './rules';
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
  clock,
  newId,
}: ParkingServiceDeps): ParkingService {
  const today = () => toLocalDate(clock.now());

  /** Checks every rule and returns the values to store. Throws AppError. */
  async function validate(input: ParkingInput, storedDate: string | null) {
    if (input.buildingId === null) {
      throw new AppError('E_VALIDATION', { field: 'building', message: 'Choose a building' });
    }
    // Shape and length of every field first (SPEC.md 4.2), then the lookups and the zone rules.
    const level = validateLevel(input.level);
    const lotNumber = validateLot(input.lotNumber);
    const building = await buildings.getBuilding(input.buildingId);
    if (!building) throw new AppError('E_NOT_FOUND', { field: 'building' });

    if (building.zones.length > 0) {
      if (input.zoneId === null || !building.zones.some((zone) => zone.id === input.zoneId)) {
        throw new AppError('E_VALIDATION', { field: 'zone', message: 'Choose a zone' });
      }
    } else if (input.zoneId !== null) {
      throw new AppError('E_VALIDATION', { field: 'zone', message: 'Choose a zone' });
    }

    return {
      buildingId: building.id,
      zoneId: input.zoneId,
      level,
      lotNumber,
      parkedOn: validateDate(input.parkedOn, today(), storedDate),
    };
  }

  return {
    defaultDate: today,

    async createParking(input) {
      const values = await validate(input, null);
      const parking: Parking = {
        id: newId(),
        ...values,
        createdAt: clock.now().toISOString(),
      };
      await repository.insert(parking);
      return parking;
    },

    async updateParking(id, input) {
      const stored = await repository.get(id);
      if (!stored) throw new AppError('E_NOT_FOUND');
      const values = await validate(input, stored.parkedOn);
      const parking: Parking = { id, ...values, createdAt: stored.createdAt };
      await repository.update(parking);
      return parking;
    },

    async deleteParking(id) {
      await repository.delete(id);
    },

    async getParking(id) {
      return repository.get(id);
    },

    async listParkings() {
      const items = await repository.list();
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
