import { createFakeBuildingRepository } from '@/features/buildings/fake-repository';
import { createSqliteBuildingRepository } from '@/features/buildings/sqlite-repository';
import type { BuildingRepository } from '@/features/buildings/types';
import { createFakeParkingRepository } from '@/features/parking/fake-repository';
import { createSqliteParkingRepository } from '@/features/parking/sqlite-repository';
import type { ParkingRepository } from '@/features/parking/types';
import {
  createFakePhotoRepository,
  createFakePhotoStore,
  createFilePhotoStore,
  createSqlitePhotoRepository,
  type PhotoRepository,
  type PhotoStore,
} from '@/features/photos';
import { createFakeData } from '@/shared/fake-data';

import { createMemoryFileOps } from '../helpers/photo-fakes';
import { openTestDatabases } from '../helpers/node-sqlite-db';

export interface PhotoHarness {
  buildings: BuildingRepository;
  parkings: ParkingRepository;
  photos: PhotoRepository;
  dispose(): Promise<void>;
}

export interface PhotoHarnessFactory {
  name: 'sqlite' | 'fake';
  create(): Promise<PhotoHarness>;
}

export const photoHarnessFactories: readonly PhotoHarnessFactory[] = [
  {
    name: 'sqlite',
    async create() {
      const databases = await openTestDatabases();
      return {
        buildings: createSqliteBuildingRepository(databases),
        parkings: createSqliteParkingRepository(databases),
        photos: createSqlitePhotoRepository(databases),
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
        dispose: () => Promise.resolve(),
      });
    },
  },
];

export interface PhotoStoreFactory {
  name: 'file' | 'fake';
  create(): PhotoStore;
}

export const photoStoreFactories: readonly PhotoStoreFactory[] = [
  { name: 'file', create: () => createFilePhotoStore({ fs: createMemoryFileOps(), directory: '/documents/photos' }) },
  { name: 'fake', create: () => createFakePhotoStore() },
];
