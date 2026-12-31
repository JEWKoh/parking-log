import { deleteAllData } from '@/features/parking';

import { createSqliteApp } from '../helpers/app';
import { failingAfter, openTestDatabases, type TestDatabases } from '../helpers/node-sqlite-db';

const TABLES = ['parking', 'building_zone', 'building'] as const;

async function counts(dbs: TestDatabases): Promise<number[]> {
  const result: number[] = [];
  for (const table of TABLES) {
    const row = await dbs.write.getFirst(`SELECT COUNT(*) AS n FROM ${table}`);
    result.push(Number(row?.n));
  }
  return result;
}

describe('delete all my data', () => {
  let dbs: TestDatabases;

  async function seed() {
    const app = createSqliteApp(dbs);
    const mall = await app.buildings.addBuilding('Mall One');
    const harbour = await app.buildings.addBuilding('Harbour Tower');
    const zone = await app.buildings.addZone(mall.id, 'Green Zone');
    await app.buildings.setHome(harbour.id);
    await app.parking.createParking({
      buildingId: mall.id,
      zoneId: zone.id,
      level: 'B2',
      lotNumber: 'A-12',
      parkedOn: app.parking.defaultDate(),
    });
  }

  beforeEach(async () => {
    dbs = await openTestDatabases();
    await seed();
  });

  afterEach(async () => {
    await dbs.cleanup();
  });

  it('T-DATA-001: after delete all, no row remains in any table', async () => {
    expect(await counts(dbs)).toEqual([1, 1, 2]);
    await deleteAllData(dbs.write);
    expect(await counts(dbs)).toEqual([0, 0, 0]);
    expect(await dbs.write.getAll('SELECT id FROM building WHERE is_home = 1')).toEqual([]);
  });

  it('T-DATA-002: a failure during delete all rolls back and keeps the data', async () => {
    await expect(deleteAllData(failingAfter(dbs.write, 1))).rejects.toThrow();
    expect(await counts(dbs)).toEqual([1, 1, 2]);
  });

  /** Holds a read snapshot on the read connection, which keeps a TRUNCATE checkpoint busy. */
  async function holdReader(): Promise<() => Promise<void>> {
    await dbs.read.execBatch('BEGIN');
    await dbs.read.getAll('SELECT id FROM building');
    return () => dbs.read.execBatch('COMMIT');
  }

  it('T-DATA-005: when the log cannot be truncated delete all reports it instead of success', async () => {
    const release = await holdReader();
    try {
      await expect(deleteAllData(dbs.write)).rejects.toMatchObject({
        name: 'AppError',
        message: expect.stringMatching(/deleted.*try again/i),
      });
    } finally {
      await release();
    }
  });

  it('T-DATA-006: a busy checkpoint is tried again and succeeds once the reader is done', async () => {
    const release = await holdReader();
    const timer = setTimeout(() => void release(), 120);
    try {
      await expect(deleteAllData(dbs.write)).resolves.toBeUndefined();
      expect(await counts(dbs)).toEqual([0, 0, 0]);
    } finally {
      clearTimeout(timer);
    }
  });
});
