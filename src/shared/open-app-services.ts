import {
  createBuildingService,
  createSqliteBuildingRepository,
} from '@/features/buildings';
import {
  createExpiryService,
  createParkingService,
  createSqliteExpiryRepository,
  createSqliteParkingRepository,
  deleteAllData,
} from '@/features/parking';
import {
  createCameraPort,
  createExpoFileOps,
  createFilePhotoStore,
  createGalleryPort,
  createImageProcessor,
  createPhotoService,
  createSqlitePhotoRepository,
  createTempFiles,
  photoDirectory,
} from '@/features/photos';
import { applyVisit, createSqliteTrendsReader, createTrendsService } from '@/features/trends';
import { systemClock } from '@/shared/clock';
import { checkpoint, openDatabases, startAgain } from '@/shared/db';
import { createExpoSqliteOpener } from '@/shared/db/expo-sqlite-adapter';
import { newId } from '@/shared/id';
import type { DatabaseOpener } from '@/shared/db/types';
import type { AppServices } from '@/shared/services';

/** The app's wiring: the real database, the system clock and the UUID generator. */
export async function openAppServices(opener: DatabaseOpener = createExpoSqliteOpener()): Promise<AppServices> {
  const databases = await openDatabases(opener);
  const buildingRepository = createSqliteBuildingRepository(databases);
  const parkingRepository = createSqliteParkingRepository(databases);
  const photoRepository = createSqlitePhotoRepository(databases);
  const photoStore = createFilePhotoStore({ fs: createExpoFileOps(), directory: photoDirectory() });
  const photos = createPhotoService({
    repository: photoRepository,
    store: photoStore,
    gallery: createGalleryPort(),
    camera: createCameraPort(),
    processor: createImageProcessor(),
    temp: createTempFiles(),
    clock: systemClock,
    newId,
  });
  // The trends read through the query-only connection. Only repositories use the write connection.
  const trendsReader = createSqliteTrendsReader(databases);
  return {
    clock: systemClock,
    trends: createTrendsService({ parkings: trendsReader, memory: trendsReader, clock: systemClock }),
    expiry: createExpiryService({
      repository: createSqliteExpiryRepository(databases),
      photoStore,
      clock: systemClock,
      apply: applyVisit,
    }),
    buildings: createBuildingService({ repository: buildingRepository, clock: systemClock, newId }),
    parking: createParkingService({
      repository: parkingRepository,
      buildings: buildingRepository,
      photos: photoRepository,
      photoStore,
      clock: systemClock,
      newId,
    }),
    photos: {
      ...photos,
      // Deleted rows can leave text in the log file, so a clean-up that removed photos truncates it.
      async cleanUp() {
        const result = await photos.cleanUp();
        if (result.expired > 0) await checkpoint(databases.write).catch(() => undefined);
        return result;
      },
    },
    deleteAllData: () => deleteAllData(databases.write, opener, photoStore),
  };
}

/** "Start again" on the damaged-database screen: removes the damaged files, then opens a new empty database. */
export async function startAgainAndOpen(): Promise<AppServices> {
  const opener = createExpoSqliteOpener();
  await startAgain(opener);
  return openAppServices(opener);
}
