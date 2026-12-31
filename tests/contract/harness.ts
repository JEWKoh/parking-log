import { createFakeBuildingRepository } from '@/features/buildings/fake-repository';
import { createSqliteBuildingRepository } from '@/features/buildings/sqlite-repository';
import type { BuildingRepository } from '@/features/buildings/types';
import { createFakeParkingRepository } from '@/features/parking/fake-repository';
import { createSqliteParkingRepository } from '@/features/parking/sqlite-repository';
import type { ParkingRepository } from '@/features/parking/types';
import { createFakeData } from '@/shared/fake-data';

import { openTestDatabases } from '../helpers/node-sqlite-db';

export interface Harness {
  buildings: BuildingRepository;
  parkings: ParkingRepository;
  dispose(): Promise<void>;
}

export interface HarnessFactory {
  name: 'sqlite' | 'fake';
  create(): Promise<Harness>;
}

export const harnessFactories: readonly HarnessFactory[] = [
  {
    name: 'sqlite',
    async create() {
      const databases = await openTestDatabases();
      return {
        buildings: createSqliteBuildingRepository(databases),
        parkings: createSqliteParkingRepository(databases),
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
        dispose: () => Promise.resolve(),
      });
    },
  },
];
