import type { FakeData } from '@/shared/fake-data';

import type { ParkingPhoto, PhotoRepository, PhotoSummary } from './types';

function inOrder(a: ParkingPhoto, b: ParkingPhoto): number {
  if (a.parkingId !== b.parkingId) return a.parkingId < b.parkingId ? -1 : 1;
  return a.position - b.position;
}

/** An in-memory PhotoRepository that follows the same rules as the SQLite one. */
export function createFakePhotoRepository(data: FakeData): PhotoRepository {
  return {
    async listForParking(parkingId) {
      return data.photos
        .filter((photo) => photo.parkingId === parkingId)
        .sort(inOrder)
        .map((photo) => ({ ...photo }));
    },

    async summaryByParking() {
      const summaries = new Map<string, PhotoSummary>();
      for (const photo of [...data.photos].sort(inOrder)) {
        const found = summaries.get(photo.parkingId);
        if (found) found.count += 1;
        else summaries.set(photo.parkingId, { parkingId: photo.parkingId, count: 1, firstFileName: photo.fileName });
      }
      return [...summaries.values()];
    },

    async listExpired(cutoff) {
      const newest = [...data.parkings].sort((a, b) => {
        if (a.parkedOn !== b.parkedOn) return a.parkedOn < b.parkedOn ? 1 : -1;
        return a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0;
      })[0];
      return data.photos
        .filter((photo) => photo.addedOn < cutoff && photo.parkingId !== newest?.id)
        .sort((a, b) => (a.addedOn !== b.addedOn ? (a.addedOn < b.addedOn ? -1 : 1) : inOrder(a, b)))
        .map((photo) => ({ ...photo }));
    },

    async deleteRows(fileNames) {
      const touched = new Set(data.photos.filter((photo) => fileNames.includes(photo.fileName)).map((photo) => photo.parkingId));
      data.photos = data.photos.filter((photo) => !fileNames.includes(photo.fileName));
      for (const parkingId of touched) {
        data.photos
          .filter((photo) => photo.parkingId === parkingId)
          .sort(inOrder)
          .forEach((photo, index) => {
            photo.position = index + 1;
          });
      }
    },

    async fileNames() {
      return data.photos.map((photo) => photo.fileName);
    },
  };
}
