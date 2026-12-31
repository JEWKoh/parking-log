import type { FakeData, MemoryRecord } from '@/shared/fake-data';

import type { ExpiryRepository, ScoreRow } from './types';

function compare(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function snapshot(data: FakeData): Pick<FakeData, 'parkings' | 'photos' | 'memory'> {
  return {
    parkings: data.parkings.map((row) => ({ ...row })),
    photos: data.photos.map((row) => ({ ...row })),
    memory: data.memory.map((row) => ({ ...row })),
  };
}

/** The same rules as the SQLite expiry repository. A throw puts the data back as it was. */
export function createFakeExpiryRepository(data: FakeData): ExpiryRepository {
  return {
    async expire(cutoff, apply) {
      const before = snapshot(data);
      try {
        const newest = [...data.parkings].sort((a, b) => compare(b.parkedOn, a.parkedOn) || compare(b.createdAt, a.createdAt))[0];
        const expired = data.parkings
          .filter((parking) => parking.parkedOn < cutoff && parking !== newest)
          .sort((a, b) => compare(a.parkedOn, b.parkedOn) || compare(a.createdAt, b.createdAt));
        const fileNames: string[] = [];
        for (const parking of expired) {
          const stored: ScoreRow[] = data.memory
            .filter((row) => row.buildingId === parking.buildingId)
            .sort((a, b) => compare(b.lastOn, a.lastOn) || compare(a.level, b.level))
            .map(({ zoneId, level, score, lastOn }) => ({ zoneId, level, score, lastOn }));
          const scores = apply(stored, { zoneId: parking.zoneId, level: parking.level, parkedOn: parking.parkedOn });
          const rows: MemoryRecord[] = scores.map((score) => ({
            id: JSON.stringify([parking.buildingId, score.zoneId ?? '', score.level]),
            buildingId: parking.buildingId,
            ...score,
          }));
          data.memory = [...data.memory.filter((row) => row.buildingId !== parking.buildingId), ...rows];
          fileNames.push(
            ...data.photos
              .filter((photo) => photo.parkingId === parking.id)
              .sort((a, b) => a.position - b.position)
              .map((photo) => photo.fileName),
          );
          data.photos = data.photos.filter((photo) => photo.parkingId !== parking.id);
          data.parkings = data.parkings.filter((row) => row.id !== parking.id);
        }
        return { count: expired.length, fileNames };
      } catch (error) {
        Object.assign(data, before);
        throw error;
      }
    },

    async forgetMemoryBefore(cutoff) {
      const newest = new Map<string, string>();
      for (const row of data.memory) {
        const seen = newest.get(row.buildingId);
        if (seen === undefined || row.lastOn > seen) newest.set(row.buildingId, row.lastOn);
      }
      // A saved record is a visit too: a building visited since the cutoff keeps its memory.
      for (const parking of data.parkings) {
        const seen = newest.get(parking.buildingId);
        if (seen !== undefined && parking.parkedOn > seen) newest.set(parking.buildingId, parking.parkedOn);
      }
      const kept = data.memory.filter((row) => (newest.get(row.buildingId) ?? '') >= cutoff);
      const removed = data.memory.length - kept.length;
      data.memory = kept;
      return removed;
    },
  };
}
