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
} from '@/features/parking';
import { createFakeParkingRepository } from '@/features/parking/fake-repository';
import { createSqliteParkingRepository } from '@/features/parking/sqlite-repository';
import type { ParkingRepository, ParkingService } from '@/features/parking/types';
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
  type MemoryReader,
  type ParkingReader,
  type TrendsService,
} from '@/features/trends';
import type { Databases } from '@/shared/db/types';
import { createFakeData } from '@/shared/fake-data';
import type { AppServices } from '@/shared/services';
import type { Clock, IdGenerator } from '@/shared/types';

import { createFakeCamera, createFakeGallery, createFakeProcessor, createFakeTemp } from './photo-fakes';

export interface MutableClock extends Clock {
  set(date: Date): void;
  advanceMinutes(minutes: number): void;
}

/** Local time, so the tests do not depend on the machine's time zone. */
export function localDate(year: number, month: number, day: number, hour = 12, minute = 0): Date {
  return new Date(year, month - 1, day, hour, minute, 0, 0);
}

export function createClock(start: Date = localDate(2026, 6, 15)): MutableClock {
  let current = start;
  return {
    now: () => new Date(current.getTime()),
    set(date) {
      current = date;
    },
    advanceMinutes(minutes) {
      current = new Date(current.getTime() + minutes * 60_000);
    },
  };
}

export function sequentialIds(prefix = 'id'): IdGenerator {
  let n = 0;
  return () => {
    n += 1;
    return `${prefix}-${n}`;
  };
}

export interface TestApp {
  clock: MutableClock;
  buildingRepository: BuildingRepository;
  parkingRepository: ParkingRepository;
  photoRepository: PhotoRepository;
  photoStore: PhotoStore;
  buildings: BuildingService;
  parking: ParkingService;
  photos: PhotoService;
  trends: TrendsService;
  expiry: ExpiryService;
}

export interface TestAppOptions {
  now?: Date;
  /** Prefix of the generated ids, to keep two apps on one database apart. */
  idPrefix?: string;
}

/** Real services on the in-memory fakes, with an injected clock and id generator. */
export function createFakeApp(options: TestAppOptions = {}): TestApp {
  const data = createFakeData();
  return wire(
    createFakeBuildingRepository(data),
    createFakeParkingRepository(data),
    createFakePhotoRepository(data),
    { reader: createFakeTrendsReader(data), expiry: createFakeExpiryRepository(data) },
    options,
  );
}

/** Real services on the SQLite repositories (node:sqlite). */
export function createSqliteApp(
  databases: Pick<Databases, 'write' | 'read'>,
  options: TestAppOptions = {},
): TestApp {
  return wire(
    createSqliteBuildingRepository(databases),
    createSqliteParkingRepository(databases),
    createSqlitePhotoRepository(databases),
    { reader: createSqliteTrendsReader(databases), expiry: createSqliteExpiryRepository(databases) },
    options,
  );
}

function wire(
  buildingRepository: BuildingRepository,
  parkingRepository: ParkingRepository,
  photoRepository: PhotoRepository,
  part3: { reader: ParkingReader & MemoryReader; expiry: ExpiryRepository },
  options: TestAppOptions,
): TestApp {
  const clock = createClock(options.now);
  const newId = sequentialIds(options.idPrefix);
  const photoStore = createFakePhotoStore();
  return {
    clock,
    buildingRepository,
    parkingRepository,
    photoRepository,
    photoStore,
    buildings: createBuildingService({ repository: buildingRepository, clock, newId }),
    parking: createParkingService({
      repository: parkingRepository,
      buildings: buildingRepository,
      photos: photoRepository,
      photoStore,
      clock,
      newId,
    }),
    photos: createPhotoService({
      repository: photoRepository,
      store: photoStore,
      gallery: createFakeGallery(),
      camera: createFakeCamera(),
      processor: createFakeProcessor(),
      temp: createFakeTemp(),
      clock,
      newId,
    }),
    trends: createTrendsService({ parkings: part3.reader, memory: part3.reader, clock }),
    expiry: createExpiryService({ repository: part3.expiry, photoStore, clock, apply: applyVisit }),
  };
}

export function toServices(app: TestApp, deleteAllData: () => Promise<void> = () => Promise.resolve()): AppServices {
  return {
    buildings: app.buildings,
    parking: app.parking,
    photos: app.photos,
    trends: app.trends,
    expiry: app.expiry,
    clock: app.clock,
    deleteAllData,
  };
}
