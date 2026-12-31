/**
 * Real services on the fakes or on SQLite, with the Part 3 modules: the trends service, the
 * expiry service and their repositories. The clock and the ids are injected.
 *
 * API the Part 3 code provides (design.md sections 3 and 4):
 * - `@/features/trends`: applyVisit, createTrendsService, createFakeTrendsReader, createSqliteTrendsReader
 * - `@/features/parking`: createExpiryService, createFakeExpiryRepository, createSqliteExpiryRepository
 * - `FakeData.memory` holds the fake memory rows.
 */
import { createBuildingService } from '@/features/buildings';
import { createFakeBuildingRepository } from '@/features/buildings/fake-repository';
import { createSqliteBuildingRepository } from '@/features/buildings/sqlite-repository';
import type { BuildingRepository, BuildingService } from '@/features/buildings/types';
import {
  createExpiryService,
  createFakeExpiryRepository,
  createParkingService,
  createSqliteExpiryRepository,
  type ExpiryRepository,
  type ExpiryService,
  type ParkingRepository,
  type ParkingService,
} from '@/features/parking';
import { createFakeParkingRepository } from '@/features/parking/fake-repository';
import { createSqliteParkingRepository } from '@/features/parking/sqlite-repository';
import {
  createFakePhotoRepository,
  createFakePhotoStore,
  createPhotoService,
  createSqlitePhotoRepository,
  type PhotoRepository,
  type PhotoService,
  type PhotoStore,
} from '@/features/photos';
import {
  applyVisit,
  createFakeTrendsReader,
  createSqliteTrendsReader,
  createTrendsService,
  type TrendsService,
} from '@/features/trends';
import type { Databases } from '@/shared/db/types';
import { createFakeData, type FakeData } from '@/shared/fake-data';
import type { AppServices } from '@/shared/services';

import { createClock, localDate, sequentialIds, type MutableClock } from './app';
import { createFakeCamera, createFakeGallery, createFakeProcessor, createFakeTemp, jpegBytes } from './photo-fakes';

export interface TrendsApp {
  clock: MutableClock;
  buildings: BuildingService;
  parking: ParkingService;
  photos: PhotoService;
  trends: TrendsService;
  expiry: ExpiryService;
  buildingRepository: BuildingRepository;
  parkingRepository: ParkingRepository;
  photoRepository: PhotoRepository;
  expiryRepository: ExpiryRepository;
  store: PhotoStore;
  /** The fake data, or null when the app runs on SQLite. */
  data: FakeData | null;
  /**
   * Saves a parking straight into the repository, so a test can use a date outside the 60-day
   * window. Dates and creation times rise with every call. Returns the parking id.
   */
  visit(input: VisitInput): Promise<string>;
  services(deleteAllData?: () => Promise<void>): AppServices;
}

export interface VisitInput {
  buildingId: string;
  level: string;
  parkedOn: string;
  zoneId?: string | null;
  lotNumber?: string;
  /** Photo file names. Their files are written to the store. */
  photos?: readonly string[];
}

export interface TrendsAppOptions {
  now?: Date;
  wrapExpiryRepository?: (repository: ExpiryRepository) => ExpiryRepository;
  wrapStore?: (store: PhotoStore) => PhotoStore;
}

export function createFakeTrendsApp(options: TrendsAppOptions = {}): TrendsApp {
  const data = createFakeData();
  return wire(
    {
      buildings: createFakeBuildingRepository(data),
      parkings: createFakeParkingRepository(data),
      photos: createFakePhotoRepository(data),
      expiry: createFakeExpiryRepository(data),
      reader: createFakeTrendsReader(data),
    },
    data,
    options,
  );
}

export function createSqliteTrendsApp(
  databases: Pick<Databases, 'write' | 'read'>,
  options: TrendsAppOptions = {},
): TrendsApp {
  return wire(
    {
      buildings: createSqliteBuildingRepository(databases),
      parkings: createSqliteParkingRepository(databases),
      photos: createSqlitePhotoRepository(databases),
      expiry: createSqliteExpiryRepository(databases),
      reader: createSqliteTrendsReader(databases),
    },
    null,
    options,
  );
}

interface Parts {
  buildings: BuildingRepository;
  parkings: ParkingRepository;
  photos: PhotoRepository;
  expiry: ExpiryRepository;
  reader: ReturnType<typeof createFakeTrendsReader>;
}

function wire(parts: Parts, data: FakeData | null, options: TrendsAppOptions): TrendsApp {
  const clock = createClock(options.now ?? localDate(2026, 6, 15));
  const newId = sequentialIds('id');
  const store = (options.wrapStore ?? ((s) => s))(createFakePhotoStore());
  const expiryRepository = (options.wrapExpiryRepository ?? ((r) => r))(parts.expiry);
  let created = 0;
  const app: TrendsApp = {
    clock,
    buildings: createBuildingService({ repository: parts.buildings, clock, newId }),
    parking: createParkingService({
      repository: parts.parkings,
      buildings: parts.buildings,
      photos: parts.photos,
      photoStore: store,
      clock,
      newId,
    }),
    photos: createPhotoService({
      repository: parts.photos,
      store,
      gallery: createFakeGallery(),
      camera: createFakeCamera(),
      processor: createFakeProcessor(),
      temp: createFakeTemp(),
      clock,
      newId,
    }),
    trends: createTrendsService({ parkings: parts.reader, memory: parts.reader, clock }),
    expiry: createExpiryService({ repository: expiryRepository, photoStore: store, clock, apply: applyVisit }),
    buildingRepository: parts.buildings,
    parkingRepository: parts.parkings,
    photoRepository: parts.photos,
    expiryRepository,
    store,
    data,
    async visit(input) {
      created += 1;
      const id = `visit-${created}`;
      const createdAt = new Date(Date.UTC(2026, 0, 1) + created * 60_000).toISOString();
      for (const fileName of input.photos ?? []) await store.write(fileName, jpegBytes());
      await parts.parkings.insert(
        {
          id,
          buildingId: input.buildingId,
          zoneId: input.zoneId ?? null,
          level: input.level,
          lotNumber: input.lotNumber ?? 'A-12',
          parkedOn: input.parkedOn,
          createdAt,
        },
        (input.photos ?? []).map((fileName) => ({ fileName, addedOn: input.parkedOn })),
      );
      return id;
    },
    services(deleteAllData = () => Promise.resolve()) {
      return {
        buildings: app.buildings,
        parking: app.parking,
        photos: app.photos,
        trends: app.trends,
        expiry: app.expiry,
        clock,
        deleteAllData,
      };
    },
  };
  return app;
}
