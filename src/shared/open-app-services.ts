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
import { openDatabases, startAgain } from '@/shared/db';
import { createExpoSqliteOpener } from '@/shared/db/expo-sqlite-adapter';
import { newId } from '@/shared/id';
import type { DatabaseOpener } from '@/shared/db/types';
import type { AppServices } from '@/shared/services';

/** The app's wiring: the real database, the system clock and the UUID generator. */
export async function openAppServices(opener: DatabaseOpener = createExpoSqliteOpener()): Promise<AppServices> {
  const databases = await openDatabases(opener);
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
    deleteAllData: () => deleteAllData(databases.write, opener),
  };
}

/** "Start again" on the damaged-database screen: removes the damaged files, then opens a new empty database. */
export async function startAgainAndOpen(): Promise<AppServices> {
  const opener = createExpoSqliteOpener();
  await startAgain(opener);
  return openAppServices(opener);
}
