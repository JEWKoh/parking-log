import { deleteAllData, createParkingService } from '@/features/parking';
import { createSqliteParkingRepository } from '@/features/parking/sqlite-repository';
import { createSqliteBuildingRepository } from '@/features/buildings/sqlite-repository';
import { createBuildingService } from '@/features/buildings';
import { createFilePhotoStore, createSqlitePhotoRepository, type PhotoStore } from '@/features/photos';

import { createClock, sequentialIds } from '../helpers/app';
import {
  createNodeSqliteOpener,
  fileTextContains,
  openTestDatabases,
  type TestDatabases,
} from '../helpers/node-sqlite-db';
import { createMemoryFileOps, jpegBytes, type MemoryFileOps } from '../helpers/photo-fakes';

describe('delete all my data with photos', () => {
  let dbs: TestDatabases;
  let fs: MemoryFileOps;
  let store: PhotoStore;

  beforeEach(async () => {
    dbs = await openTestDatabases();
    fs = createMemoryFileOps();
    store = createFilePhotoStore({ fs, directory: '/documents/photos' });
    const clock = createClock();
    const newId = sequentialIds('id');
    const buildingRepository = createSqliteBuildingRepository(dbs);
    const buildings = createBuildingService({ repository: buildingRepository, clock, newId });
    const parking = createParkingService({
      repository: createSqliteParkingRepository(dbs),
      buildings: buildingRepository,
      photos: createSqlitePhotoRepository(dbs),
      photoStore: store,
      clock,
      newId,
    });
    const mall = await buildings.addBuilding('Quartz Plaza Eleven');
    await parking.createParking(
      { buildingId: mall.id, zoneId: null, level: 'B2', lotNumber: 'A-12', parkedOn: parking.defaultDate() },
      { add: [{ fileName: 'id-90.jpg', bytes: jpegBytes() }, { fileName: 'id-91.jpg', bytes: jpegBytes() }], remove: [] },
    );
  });

  afterEach(async () => {
    await dbs.cleanup();
  });

  it('T-DATA-010: delete all removes the photo rows and every photo file, and no file name stays readable in the database files', async () => {
    expect((await store.list()).sort()).toEqual(['id-90.jpg', 'id-91.jpg']);
    expect(await dbs.write.getAll('SELECT file_name FROM parking_photo')).toHaveLength(2);

    await deleteAllData(dbs.write, createNodeSqliteOpener(dbs.path), store);

    expect(await dbs.write.getAll('SELECT file_name FROM parking_photo')).toEqual([]);
    expect(await store.list()).toEqual([]);
    expect([...fs.files.keys()]).toEqual([]);
    expect(fileTextContains(dbs.path, 'id-90.jpg')).toBe(false);
    expect(fileTextContains(dbs.path, 'Quartz Plaza Eleven')).toBe(false);
  });

  it('T-DATA-011: a photo file that cannot be removed is reported instead of success, after the rows are gone', async () => {
    const stuck = { removeAll: () => Promise.reject(new Error('read-only')) };
    await expect(deleteAllData(dbs.write, createNodeSqliteOpener(dbs.path), stuck)).rejects.toMatchObject({
      name: 'AppError',
      message: expect.stringMatching(/photos.*not removed|try again/i),
    });
    expect(await dbs.write.getAll('SELECT file_name FROM parking_photo')).toEqual([]);
  });
});
