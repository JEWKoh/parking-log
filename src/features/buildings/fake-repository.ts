import { BUILDING_NAME_MAX, ZONE_NAME_MAX } from '@/shared/constants';
import { AppError } from '@/shared/errors';
import type { FakeData } from '@/shared/fake-data';

import { foldName } from './rules';
import type { Building, BuildingRepository, Zone } from './types';

function checkName(name: string, max: number): void {
  if (name !== name.trim() || name.length < 1 || name.length > max) {
    throw new AppError('E_VALIDATION', { field: 'name' });
  }
}

/** An in-memory BuildingRepository that follows the same rules as the SQLite one. */
export function createFakeBuildingRepository(data: FakeData): BuildingRepository {
  function zonesOf(buildingId: string): Zone[] {
    return data.zones
      .filter((zone) => zone.buildingId === buildingId)
      .map((zone) => ({ ...zone }))
      .sort((a, b) => (foldName(a.name) < foldName(b.name) ? -1 : 1));
  }

  function toBuilding(id: string): Building | null {
    const record = data.buildings.find((building) => building.id === id);
    if (!record) return null;
    const used = data.parkings
      .filter((parking) => parking.buildingId === id)
      .map((parking) => parking.createdAt)
      .sort();
    return { ...record, lastUsedAt: used.at(-1) ?? null, zones: zonesOf(id) };
  }

  function nameTaken(name: string, exceptId: string | null): boolean {
    return data.buildings.some(
      (building) => building.id !== exceptId && foldName(building.name) === foldName(name),
    );
  }

  function zoneNameTaken(buildingId: string, name: string, exceptId: string | null): boolean {
    return data.zones.some(
      (zone) =>
        zone.id !== exceptId && zone.buildingId === buildingId && foldName(zone.name) === foldName(name),
    );
  }

  return {
    async listBuildings() {
      const all = data.buildings.map((building) => toBuilding(building.id));
      return all.filter((building): building is Building => building !== null);
    },

    async getBuilding(id) {
      return toBuilding(id);
    },

    async insertBuilding(building) {
      checkName(building.name, BUILDING_NAME_MAX);
      if (nameTaken(building.name, null)) throw new AppError('E_DUPLICATE', { field: 'name' });
      data.buildings.push({ ...building, isHome: false });
    },

    async insertBuildingAsHome(building) {
      checkName(building.name, BUILDING_NAME_MAX);
      if (nameTaken(building.name, null)) throw new AppError('E_DUPLICATE', { field: 'name' });
      for (const existing of data.buildings) existing.isHome = false;
      data.buildings.push({ ...building, isHome: true });
    },

    async renameBuilding(id, name) {
      const record = data.buildings.find((building) => building.id === id);
      if (!record) throw new AppError('E_NOT_FOUND');
      checkName(name, BUILDING_NAME_MAX);
      if (nameTaken(name, id)) throw new AppError('E_DUPLICATE', { field: 'name' });
      record.name = name;
    },

    async deleteBuilding(id) {
      if (!data.buildings.some((building) => building.id === id)) {
        throw new AppError('E_NOT_FOUND');
      }
      if (data.parkings.some((parking) => parking.buildingId === id)) {
        throw new AppError('E_IN_USE');
      }
      data.buildings = data.buildings.filter((building) => building.id !== id);
      data.zones = data.zones.filter((zone) => zone.buildingId !== id);
      data.memory = data.memory.filter((row) => row.buildingId !== id);
    },

    async setHome(id) {
      if (!data.buildings.some((building) => building.id === id)) {
        throw new AppError('E_NOT_FOUND');
      }
      for (const building of data.buildings) building.isHome = building.id === id;
    },

    async clearHome() {
      for (const building of data.buildings) building.isHome = false;
    },

    async insertZone(zone) {
      checkName(zone.name, ZONE_NAME_MAX);
      if (!data.buildings.some((building) => building.id === zone.buildingId)) {
        throw new AppError('E_NOT_FOUND');
      }
      if (zoneNameTaken(zone.buildingId, zone.name, null)) {
        throw new AppError('E_DUPLICATE', { field: 'name' });
      }
      data.zones.push({ ...zone });
    },

    async renameZone(id, name) {
      const record = data.zones.find((zone) => zone.id === id);
      if (!record) throw new AppError('E_NOT_FOUND');
      checkName(name, ZONE_NAME_MAX);
      if (zoneNameTaken(record.buildingId, name, id)) {
        throw new AppError('E_DUPLICATE', { field: 'name' });
      }
      record.name = name;
    },

    async deleteZone(id) {
      if (!data.zones.some((zone) => zone.id === id)) throw new AppError('E_NOT_FOUND');
      if (data.parkings.some((parking) => parking.zoneId === id)) {
        throw new AppError('E_IN_USE');
      }
      data.zones = data.zones.filter((zone) => zone.id !== id);
      data.memory = data.memory.filter((row) => row.zoneId !== id);
    },
  };
}
