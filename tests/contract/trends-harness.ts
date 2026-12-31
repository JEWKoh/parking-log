import { createFakeBuildingRepository } from '@/features/buildings/fake-repository';
import { createSqliteBuildingRepository } from '@/features/buildings/sqlite-repository';
import type { BuildingRepository } from '@/features/buildings/types';
import { createFakeExpiryRepository, createSqliteExpiryRepository, type ExpiryRepository } from '@/features/parking';
import { createFakeParkingRepository } from '@/features/parking/fake-repository';
import { createSqliteParkingRepository } from '@/features/parking/sqlite-repository';
import type { ParkingRepository } from '@/features/parking/types';
import { createFakePhotoRepository, createSqlitePhotoRepository, type PhotoRepository } from '@/features/photos';
import { createFakeTrendsReader, createSqliteTrendsReader, type MemoryReader, type ParkingReader } from '@/features/trends';
import { createFakeData } from '@/shared/fake-data';

import { openTestDatabases, type TestDatabases } from '../helpers/node-sqlite-db';

export interface TrendsHarness {
  buildings: BuildingRepository;
  parkings: ParkingRepository;
  photos: PhotoRepository;
  reader: ParkingReader & MemoryReader;
  expiry: ExpiryRepository;
  /** The real databases, or null for the fake. */
  databases: TestDatabases | null;
  dispose(): Promise<void>;
}

export interface TrendsHarnessFactory {
  name: 'sqlite' | 'fake';
  create(): Promise<TrendsHarness>;
}

/** The trends reader and the expiry repository each run on SQLite and on the fake (NF-ARC-05). */
export const trendsHarnessFactories: readonly TrendsHarnessFactory[] = [
  {
    name: 'sqlite',
    async create() {
      const databases = await openTestDatabases();
      return {
        buildings: createSqliteBuildingRepository(databases),
        parkings: createSqliteParkingRepository(databases),
        photos: createSqlitePhotoRepository(databases),
        reader: createSqliteTrendsReader(databases),
        expiry: createSqliteExpiryRepository(databases),
        databases,
        dispose: () => databases.cleanup(),
      };
    },
  },
  {
    name: 'fake',
    create() {
      const data = createFakeData();
      return Promise.resolve({
        buildings: createFakeBuildingRepository(data),
        parkings: createFakeParkingRepository(data),
        photos: createFakePhotoRepository(data),
        reader: createFakeTrendsReader(data),
        expiry: createFakeExpiryRepository(data),
        databases: null,
        dispose: () => Promise.resolve(),
      });
    },
  },
];
