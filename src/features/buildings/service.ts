import { BUILDING_NAME_MAX } from '@/shared/constants';
import { AppError } from '@/shared/errors';

import {
  foldName,
  matchesFilter,
  normaliseName,
  sortBuildings,
  validateBuildingName,
  validateZoneName,
} from './rules';
import type { BuildingService, BuildingServiceDeps } from './types';

export function createBuildingService({ repository, clock, newId }: BuildingServiceDeps): BuildingService {
  async function requireBuilding(id: string) {
    const building = await repository.getBuilding(id);
    if (!building) throw new AppError('E_NOT_FOUND');
    return building;
  }

  return {
    async addBuildingAsHome(name) {
      const id = newId();
      await repository.insertBuildingAsHome({
        id,
        name: validateBuildingName(name),
        createdAt: clock.now().toISOString(),
      });
      return requireBuilding(id);
    },

    async addBuilding(name) {
      const id = newId();
      await repository.insertBuilding({
        id,
        name: validateBuildingName(name),
        createdAt: clock.now().toISOString(),
      });
      return requireBuilding(id);
    },

    async renameBuilding(id, name) {
      await repository.renameBuilding(id, validateBuildingName(name));
    },

    async deleteBuilding(id) {
      await repository.deleteBuilding(id);
    },

    async setHome(id) {
      await repository.setHome(id);
    },

    async removeHome(id) {
      const building = await requireBuilding(id);
      if (building.isHome) await repository.clearHome();
    },

    async addZone(buildingId, name) {
      const normalised = validateZoneName(name);
      await requireBuilding(buildingId);
      const zone = { id: newId(), buildingId, name: normalised, createdAt: clock.now().toISOString() };
      await repository.insertZone(zone);
      return zone;
    },

    async renameZone(id, name) {
      await repository.renameZone(id, validateZoneName(name));
    },

    async deleteZone(id) {
      await repository.deleteZone(id);
    },

    async getBuilding(id) {
      return repository.getBuilding(id);
    },

    async listBuildings() {
      return sortBuildings(await repository.listBuildings());
    },

    async searchBuildings(text) {
      const typed = normaliseName(text);
      const all = sortBuildings(await repository.listBuildings());
      const buildings = typed === '' ? all : all.filter((building) => matchesFilter(building.name, typed));
      const exists = all.some((building) => foldName(building.name) === foldName(typed));
      const addOffer = typed === '' || typed.length > BUILDING_NAME_MAX || exists ? null : typed;
      return { buildings, addOffer };
    },
  };
}
