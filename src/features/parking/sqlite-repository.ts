import { isForeignKeyViolation } from '@/shared/db/errors';
import type { Databases } from '@/shared/db/types';
import { AppError } from '@/shared/errors';
import { readString } from '@/shared/row';

import { parseListRow, parseParkingRow } from './rows';
import type { Parking, ParkingRepository } from './types';

type Connections = Pick<Databases, 'write' | 'read'>;

export function createSqliteParkingRepository({ write, read }: Connections): ParkingRepository {
  return {
    async insert(parking) {
      try {
        await write.run(
          `INSERT INTO parking (id, building_id, zone_id, level, lot_number, parked_on, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            parking.id,
            parking.buildingId,
            parking.zoneId,
            parking.level,
            parking.lotNumber,
            parking.parkedOn,
            parking.createdAt,
          ],
        );
      } catch (error) {
        if (isForeignKeyViolation(error)) throw new AppError('E_VALIDATION');
        throw error;
      }
    },

    async update(parking) {
      let changes = 0;
      try {
        ({ changes } = await write.run(
          `UPDATE parking
              SET building_id = ?, zone_id = ?, level = ?, lot_number = ?, parked_on = ?
            WHERE id = ?`,
          [
            parking.buildingId,
            parking.zoneId,
            parking.level,
            parking.lotNumber,
            parking.parkedOn,
            parking.id,
          ],
        ));
      } catch (error) {
        if (isForeignKeyViolation(error)) throw new AppError('E_VALIDATION');
        throw error;
      }
      if (changes === 0) throw new AppError('E_NOT_FOUND');
    },

    async get(id): Promise<Parking | null> {
      const row = await read.getFirst(
        `SELECT id, building_id, zone_id, level, lot_number, parked_on, created_at
           FROM parking WHERE id = ?`,
        [id],
      );
      return row ? parseParkingRow(row) : null;
    },

    async delete(id) {
      const { changes } = await write.run('DELETE FROM parking WHERE id = ?', [id]);
      if (changes === 0) throw new AppError('E_NOT_FOUND');
    },

    async list() {
      const rows = await read.getAll(
        `SELECT p.id, p.building_id, p.zone_id, p.level, p.lot_number, p.parked_on, p.created_at,
                b.name AS building_name, z.name AS zone_name
           FROM parking p
           JOIN building b ON b.id = p.building_id
           LEFT JOIN building_zone z ON z.id = p.zone_id
          ORDER BY p.parked_on DESC, p.created_at DESC`,
      );
      return rows.map(parseListRow);
    },

    async recentLevels(buildingId, limit) {
      const rows = await read.getAll(
        `SELECT level, MAX(parked_on || ' ' || created_at) AS last_seen
           FROM parking WHERE building_id = ?
          GROUP BY level
          ORDER BY last_seen DESC
          LIMIT ?`,
        [buildingId, limit],
      );
      return rows.map((row) => readString(row, 'level', 1, 20));
    },
  };
}
