import {
  createBuildingService,
  createSqliteBuildingRepository,
} from '@/features/buildings';
import {
  createParkingService,
  createSqliteParkingRepository,
  deleteAllData,
} from '@/features/parking';
import { systemClock } from '@/shared/clock';
import { openDatabases } from '@/shared/db';
import { createExpoSqliteOpener } from '@/shared/db/expo-sqlite-adapter';
import { newId } from '@/shared/id';
import type { AppServices } from '@/shared/services';

/** The app's wiring: the real database, the system clock and the UUID generator. */
export async function openAppServices(): Promise<AppServices> {
  const databases = await openDatabases(createExpoSqliteOpener());
  const buildingRepository = createSqliteBuildingRepository(databases);
  const parkingRepository = createSqliteParkingRepository(databases);
  return {
    clock: systemClock,
    buildings: createBuildingService({ repository: buildingRepository, clock: systemClock, newId }),
    parking: createParkingService({
      repository: parkingRepository,
      buildings: buildingRepository,
      clock: systemClock,
      newId,
    }),
    deleteAllData: () => deleteAllData(databases.write),
  };
}
