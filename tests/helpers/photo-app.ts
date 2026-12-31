import { createFakeBuildingRepository } from '@/features/buildings/fake-repository';
import { createBuildingService } from '@/features/buildings';
import { createExpiryService, createFakeExpiryRepository, createParkingService, type ExpiryService } from '@/features/parking';
import { createFakeParkingRepository } from '@/features/parking/fake-repository';
import { createFakePhotoRepository, createFakePhotoStore, createPhotoService } from '@/features/photos';
import type { PhotoRepository, PhotoService, PhotoStore } from '@/features/photos';
import type { BuildingService } from '@/features/buildings';
import { applyVisit, createFakeTrendsReader, createTrendsService, type TrendsService } from '@/features/trends';
import type { ParkingRepository, ParkingService } from '@/features/parking';
import { createFakeData } from '@/shared/fake-data';
import type { AppServices } from '@/shared/services';

import { createClock, localDate, sequentialIds, type MutableClock } from './app';
import {
  createFakeCamera,
  createFakeGallery,
  createFakeProcessor,
  createFakeTemp,
  type FakeCamera,
  type FakeGallery,
  type FakeProcessor,
  type FakeTemp,
} from './photo-fakes';

export interface PhotoApp {
  clock: MutableClock;
  buildings: BuildingService;
  parking: ParkingService;
  photos: PhotoService;
  trends: TrendsService;
  expiry: ExpiryService;
  parkingRepository: ParkingRepository;
  photoRepository: PhotoRepository;
  store: PhotoStore;
  gallery: FakeGallery;
  camera: FakeCamera;
  processor: FakeProcessor;
  temp: FakeTemp;
}

export interface PhotoAppOptions {
  now?: Date;
  /** Replaces the parking repository, for example to make a write fail. */
  wrapParkingRepository?: (repository: ParkingRepository) => ParkingRepository;
  wrapStore?: (store: PhotoStore) => PhotoStore;
}

/** Real services on the in-memory fakes with fake ports, injected clock and ids. */
export function createPhotoApp(options: PhotoAppOptions = {}): PhotoApp {
  const data = createFakeData();
  const clock = createClock(options.now ?? localDate(2026, 6, 15));
  const newId = sequentialIds('id');
  const buildingRepository = createFakeBuildingRepository(data);
  const parkingRepository = (options.wrapParkingRepository ?? ((r) => r))(createFakeParkingRepository(data));
  const photoRepository = createFakePhotoRepository(data);
  const store = (options.wrapStore ?? ((s) => s))(createFakePhotoStore());
  const gallery = createFakeGallery();
  const camera = createFakeCamera();
  const processor = createFakeProcessor();
  const temp = createFakeTemp();
  const reader = createFakeTrendsReader(data);
  return {
    clock,
    buildings: createBuildingService({ repository: buildingRepository, clock, newId }),
    parking: createParkingService({
      repository: parkingRepository,
      buildings: buildingRepository,
      photos: photoRepository,
      photoStore: store,
      clock,
      newId,
    }),
    photos: createPhotoService({
      repository: photoRepository,
      store,
      gallery,
      camera,
      processor,
      temp,
      clock,
      newId,
    }),
    trends: createTrendsService({ parkings: reader, memory: reader, clock }),
    expiry: createExpiryService({ repository: createFakeExpiryRepository(data), photoStore: store, clock, apply: applyVisit }),
    parkingRepository,
    photoRepository,
    store,
    gallery,
    camera,
    processor,
    temp,
  };
}

export function toPhotoServices(app: PhotoApp, deleteAllData: () => Promise<void> = () => Promise.resolve()): AppServices {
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

/** One saved building with a parking input for it. */
export async function seedBuilding(app: PhotoApp, name = 'Quartz Plaza Eleven') {
  const building = await app.buildings.addBuilding(name);
  return {
    building,
    input: (overrides: Partial<{ level: string; lotNumber: string; parkedOn: string }> = {}) => ({
      buildingId: building.id,
      zoneId: null,
      level: 'B2',
      lotNumber: 'A-12',
      parkedOn: app.parking.defaultDate(),
      ...overrides,
    }),
  };
}
