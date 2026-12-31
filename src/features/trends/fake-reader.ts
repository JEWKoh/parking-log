import type { FakeData } from '@/shared/fake-data';

import type { MemoryReader, MemoryRecord, ParkingReader, VisitRecord } from './types';

function compare(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** The same answers as the SQLite reader, from the in-memory data. */
export function createFakeTrendsReader(data: FakeData): ParkingReader & MemoryReader {
  return {
    listVisits() {
      const visits: VisitRecord[] = [];
      for (const parking of data.parkings) {
        const building = data.buildings.find((candidate) => candidate.id === parking.buildingId);
        if (!building) continue;
        const zone = parking.zoneId === null ? null : data.zones.find((candidate) => candidate.id === parking.zoneId);
        visits.push({
          id: parking.id,
          buildingId: building.id,
          buildingName: building.name,
          isHome: building.isHome,
          zoneId: parking.zoneId,
          zoneName: zone?.name ?? null,
          level: parking.level,
          parkedOn: parking.parkedOn,
          createdAt: parking.createdAt,
        });
      }
      return Promise.resolve(visits.sort((a, b) => compare(a.parkedOn, b.parkedOn) || compare(a.createdAt, b.createdAt)));
    },

    listMemory() {
      const rows: MemoryRecord[] = [];
      for (const row of data.memory) {
        const building = data.buildings.find((candidate) => candidate.id === row.buildingId);
        if (!building) continue;
        const zone = row.zoneId === null ? null : data.zones.find((candidate) => candidate.id === row.zoneId);
        rows.push({
          buildingId: building.id,
          buildingName: building.name,
          isHome: building.isHome,
          zoneId: row.zoneId,
          zoneName: zone?.name ?? null,
          level: row.level,
          score: row.score,
          lastOn: row.lastOn,
        });
      }
      return Promise.resolve(rows.sort((a, b) => compare(b.lastOn, a.lastOn) || compare(a.level, b.level)));
    },
  };
}
