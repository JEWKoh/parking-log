import { createSqliteBuildingRepository } from '@/features/buildings/sqlite-repository';
import { createSqliteParkingRepository } from '@/features/parking/sqlite-repository';
import { deleteAllData } from '@/features/parking';
import { createFakePhotoStore } from '@/features/photos';
import { checkpoint } from '@/shared/db';

import { createNodeSqliteOpener, fileTextContains, openTestDatabases, type TestDatabases } from '../helpers/node-sqlite-db';

const NOW = '2026-06-01T09:00:00.000Z';
const INJECTION = "'; DROP TABLE parking; --";
// A lot number holds at most 20 characters, and INJECTION has 25.
const LOT_INJECTION = "';DROP TABLE parking";

describe('SQL safety and deletion on SQLite', () => {
  let dbs: TestDatabases;

  beforeEach(async () => {
    dbs = await openTestDatabases();
  });

  afterEach(async () => {
    await dbs.cleanup();
  });

  it('T-SEC-001: SQL text in a lot number and in names is stored and read back as plain text', async () => {
    const buildings = createSqliteBuildingRepository(dbs);
    const parkings = createSqliteParkingRepository(dbs);
    await buildings.insertBuilding({ id: 'b-1', name: `Mall ${INJECTION}`.slice(0, 80), createdAt: NOW });
    await buildings.insertZone({ id: 'z-1', buildingId: 'b-1', name: INJECTION, createdAt: NOW });
    await parkings.insert({
      id: 'p-1',
      buildingId: 'b-1',
      zoneId: 'z-1',
      level: 'B2',
      lotNumber: LOT_INJECTION,
      parkedOn: '2026-06-10',
      createdAt: NOW,
    });

    const list = await parkings.list();
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ lotNumber: LOT_INJECTION, zoneName: INJECTION });
    const tables = await dbs.write.getAll("SELECT name FROM sqlite_master WHERE name = 'parking'");
    expect(tables).toHaveLength(1);
  });

  it('T-SEC-002: after deleting a parking its text is not found in the file or the -wal file', async () => {
    const buildings = createSqliteBuildingRepository(dbs);
    const parkings = createSqliteParkingRepository(dbs);
    await buildings.insertBuilding({ id: 'b-1', name: 'Mall One', createdAt: NOW });
    await parkings.insert({
      id: 'p-1',
      buildingId: 'b-1',
      zoneId: null,
      level: 'B2',
      lotNumber: 'ZEBRA-LOT-9917',
      parkedOn: '2026-06-10',
      createdAt: NOW,
    });
    expect(fileTextContains(dbs.path, 'ZEBRA-LOT-9917')).toBe(true);

    await parkings.delete('p-1');
    await checkpoint(dbs.write);

    expect(fileTextContains(dbs.path, 'ZEBRA-LOT-9917')).toBe(false);
  });

  it('T-SEC-003: after deleting a building and its zones their text is not found', async () => {
    const buildings = createSqliteBuildingRepository(dbs);
    await buildings.insertBuilding({ id: 'b-1', name: 'Quartz Plaza Eleven', createdAt: NOW });
    await buildings.insertZone({ id: 'z-1', buildingId: 'b-1', name: 'Amber Wing Seven', createdAt: NOW });
    expect(fileTextContains(dbs.path, 'Quartz Plaza Eleven')).toBe(true);
    expect(fileTextContains(dbs.path, 'Amber Wing Seven')).toBe(true);

    await buildings.deleteBuilding('b-1');
    await checkpoint(dbs.write);

    expect(fileTextContains(dbs.path, 'Quartz Plaza Eleven')).toBe(false);
    expect(fileTextContains(dbs.path, 'Amber Wing Seven')).toBe(false);
  });

  it('T-SEC-004: after delete all no readable text from any record remains', async () => {
    const buildings = createSqliteBuildingRepository(dbs);
    const parkings = createSqliteParkingRepository(dbs);
    await buildings.insertBuilding({ id: 'b-1', name: 'Cobalt Arcade Twelve', createdAt: NOW });
    await buildings.insertZone({ id: 'z-1', buildingId: 'b-1', name: 'Violet Annex Four', createdAt: NOW });
    await parkings.insert({
      id: 'p-1',
      buildingId: 'b-1',
      zoneId: 'z-1',
      level: 'Mezzanine-Q',
      lotNumber: 'YAK-LOT-5521',
      parkedOn: '2026-06-10',
      createdAt: NOW,
    });
    await buildings.setHome('b-1');
    const secrets = ['Cobalt Arcade Twelve', 'Violet Annex Four', 'Mezzanine-Q', 'YAK-LOT-5521'];
    for (const text of secrets) expect(fileTextContains(dbs.path, text)).toBe(true);

    await deleteAllData(dbs.write, createNodeSqliteOpener(dbs.path), createFakePhotoStore());

    for (const text of secrets) expect(fileTextContains(dbs.path, text)).toBe(false);
  });
});
