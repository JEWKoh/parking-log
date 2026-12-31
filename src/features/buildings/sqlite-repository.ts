import type { Databases } from '@/shared/db/types';
import { isForeignKeyViolation, isUniqueViolation } from '@/shared/db/errors';
import { AppError } from '@/shared/errors';
import { readNullableString, readRecord } from '@/shared/row';

import { parseBuildingRow, parseZoneRow } from './rows';
import type { Building, BuildingRepository, NewBuilding, NewZone, Zone } from './types';

type Connections = Pick<Databases, 'write' | 'read'>;

const LAST_USED_MAX = 100;

export function createSqliteBuildingRepository({ write, read }: Connections): BuildingRepository {
  async function loadZones(): Promise<Map<string, Zone[]>> {
    const rows = await read.getAll(
      'SELECT id, building_id, name, created_at FROM building_zone ORDER BY name',
    );
    const byBuilding = new Map<string, Zone[]>();
    for (const row of rows) {
      const zone = parseZoneRow(row);
      byBuilding.set(zone.buildingId, [...(byBuilding.get(zone.buildingId) ?? []), zone]);
    }
    return byBuilding;
  }

  function toBuilding(row: unknown, zones: Map<string, Zone[]>): Building {
    const building = parseBuildingRow(row);
    return {
      ...building,
      lastUsedAt: readNullableString(readRecord(row), 'last_used_at', 1, LAST_USED_MAX),
      zones: zones.get(building.id) ?? [],
    };
  }

  return {
    async listBuildings() {
      const rows = await read.getAll(
        `SELECT b.id, b.name, b.is_home, b.created_at,
                (SELECT MAX(p.created_at) FROM parking p WHERE p.building_id = b.id) AS last_used_at
           FROM building b`,
      );
      const zones = await loadZones();
      return rows.map((row) => toBuilding(row, zones));
    },

    async getBuilding(id) {
      const row = await read.getFirst(
        `SELECT b.id, b.name, b.is_home, b.created_at,
                (SELECT MAX(p.created_at) FROM parking p WHERE p.building_id = b.id) AS last_used_at
           FROM building b WHERE b.id = ?`,
        [id],
      );
      if (!row) return null;
      return toBuilding(row, await loadZones());
    },

    async insertBuilding(building: NewBuilding) {
      try {
        await write.run('INSERT INTO building (id, name, is_home, created_at) VALUES (?, ?, 0, ?)', [
          building.id,
          building.name,
          building.createdAt,
        ]);
      } catch (error) {
        if (isUniqueViolation(error)) throw new AppError('E_DUPLICATE', { field: 'name' });
        throw error;
      }
    },

    async insertBuildingAsHome(building: NewBuilding) {
      try {
        await write.transaction(async () => {
          await write.run('INSERT INTO building (id, name, is_home, created_at) VALUES (?, ?, 0, ?)', [
            building.id,
            building.name,
            building.createdAt,
          ]);
          await write.run('UPDATE building SET is_home = 0 WHERE is_home = 1');
          await write.run('UPDATE building SET is_home = 1 WHERE id = ?', [building.id]);
        });
      } catch (error) {
        if (isUniqueViolation(error)) throw new AppError('E_DUPLICATE', { field: 'name' });
        throw error;
      }
    },

    async renameBuilding(id, name) {
      let changes = 0;
      try {
        ({ changes } = await write.run('UPDATE building SET name = ? WHERE id = ?', [name, id]));
      } catch (error) {
        if (isUniqueViolation(error)) throw new AppError('E_DUPLICATE', { field: 'name' });
        throw error;
      }
      if (changes === 0) throw new AppError('E_NOT_FOUND');
    },

    async deleteBuilding(id) {
      let changes = 0;
      try {
        ({ changes } = await write.run('DELETE FROM building WHERE id = ?', [id]));
      } catch (error) {
        if (isForeignKeyViolation(error)) throw new AppError('E_IN_USE');
        throw error;
      }
      if (changes === 0) throw new AppError('E_NOT_FOUND');
    },

    async setHome(id) {
      await write.transaction(async () => {
        await write.run('UPDATE building SET is_home = 0 WHERE is_home = 1');
        const { changes } = await write.run('UPDATE building SET is_home = 1 WHERE id = ?', [id]);
        if (changes === 0) throw new AppError('E_NOT_FOUND');
      });
    },

    async clearHome() {
      await write.run('UPDATE building SET is_home = 0 WHERE is_home = 1');
    },

    async insertZone(zone: NewZone) {
      try {
        await write.run(
          'INSERT INTO building_zone (id, building_id, name, created_at) VALUES (?, ?, ?, ?)',
          [zone.id, zone.buildingId, zone.name, zone.createdAt],
        );
      } catch (error) {
        if (isUniqueViolation(error)) throw new AppError('E_DUPLICATE', { field: 'name' });
        if (isForeignKeyViolation(error)) throw new AppError('E_NOT_FOUND');
        throw error;
      }
    },

    async renameZone(id, name) {
      let changes = 0;
      try {
        ({ changes } = await write.run('UPDATE building_zone SET name = ? WHERE id = ?', [name, id]));
      } catch (error) {
        if (isUniqueViolation(error)) throw new AppError('E_DUPLICATE', { field: 'name' });
        throw error;
      }
      if (changes === 0) throw new AppError('E_NOT_FOUND');
    },

    async deleteZone(id) {
      let changes = 0;
      try {
        ({ changes } = await write.run('DELETE FROM building_zone WHERE id = ?', [id]));
      } catch (error) {
        if (isForeignKeyViolation(error)) throw new AppError('E_IN_USE');
        throw error;
      }
      if (changes === 0) throw new AppError('E_NOT_FOUND');
    },
  };
}
