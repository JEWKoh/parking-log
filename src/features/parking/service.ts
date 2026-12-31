import { RECENT_LEVELS } from '@/shared/constants';
import { toLocalDate } from '@/shared/date';
import { AppError, type FieldProblem } from '@/shared/errors';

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
