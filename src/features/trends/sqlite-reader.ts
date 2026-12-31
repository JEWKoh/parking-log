import type { Databases } from '@/shared/db/types';

import { parseMemoryRow, parseVisitRow } from './rows';
import type { MemoryReader, ParkingReader } from './types';

/** Reads through the query-only connection. It has no way to write. */
export function createSqliteTrendsReader({ read }: Pick<Databases, 'read'>): ParkingReader & MemoryReader {
  return {
    async listVisits() {
      const rows = await read.getAll(
        `SELECT p.id, p.building_id, b.name AS building_name, b.is_home, p.zone_id, z.name AS zone_name,
                p.level, p.parked_on, p.created_at
           FROM parking p
           JOIN building b ON b.id = p.building_id
           LEFT JOIN building_zone z ON z.id = p.zone_id
          ORDER BY p.parked_on, p.created_at`,
      );
      return rows.map(parseVisitRow);
    },

    async listMemory() {
      const rows = await read.getAll(
        `SELECT m.building_id, b.name AS building_name, b.is_home, m.zone_id, z.name AS zone_name,
                m.level, m.score, m.last_on
           FROM building_memory m
           JOIN building b ON b.id = m.building_id
           LEFT JOIN building_zone z ON z.id = m.zone_id
          ORDER BY m.last_on DESC, m.level`,
      );
      return rows.map(parseMemoryRow);
    },
  };
}
