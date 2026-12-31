import { existsSync, writeFileSync } from 'node:fs';

import { deleteAllData } from '@/features/parking';
import { createFakePhotoStore } from '@/features/photos';

import { createSqliteApp } from '../helpers/app';
import {
  createNodeSqliteOpener,
  failingAfter,
  openTestDatabases,
  type NodeSqliteOpener,
  type TestDatabases,
} from '../helpers/node-sqlite-db';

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
  const photoStore = createFakePhotoStore();
  let dbs: TestDatabases;
  let opener: NodeSqliteOpener;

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
    opener = createNodeSqliteOpener(dbs.path);
    await seed();
  });

  afterEach(async () => {
    await dbs.cleanup();
  });

  it('T-DATA-001: after delete all, no row remains in any table', async () => {
    expect(await counts(dbs)).toEqual([1, 1, 2]);
    await deleteAllData(dbs.write, opener, photoStore);
    expect(await counts(dbs)).toEqual([0, 0, 0]);
    expect(await dbs.write.getAll('SELECT id FROM building WHERE is_home = 1')).toEqual([]);
  });

  it('T-DATA-002: a failure during delete all rolls back and keeps the data', async () => {
    await expect(deleteAllData(failingAfter(dbs.write, 1), opener, photoStore)).rejects.toThrow();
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
      await expect(deleteAllData(dbs.write, opener, photoStore)).rejects.toMatchObject({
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
      await expect(deleteAllData(dbs.write, opener, photoStore)).resolves.toBeUndefined();
      expect(await counts(dbs)).toEqual([0, 0, 0]);
    } finally {
      clearTimeout(timer);
    }
  });

  function copyFiles(): string[] {
    return [opener.copyPath, `${opener.copyPath}-wal`, `${opener.copyPath}-shm`];
  }

  it('T-DATA-007: delete all removes the damaged copy and its -wal and -shm files', async () => {
    for (const file of copyFiles()) writeFileSync(file, 'old damaged text');
    await deleteAllData(dbs.write, opener, photoStore);
    for (const file of copyFiles()) expect(existsSync(file)).toBe(false);
    expect(existsSync(dbs.path)).toBe(true);
    expect(await counts(dbs)).toEqual([0, 0, 0]);
  });

  it('T-DATA-008: a copy that cannot be removed is reported instead of success', async () => {
    writeFileSync(opener.copyPath, 'old damaged text');
    const stuck = { removeDamagedCopy: () => Promise.reject(new Error('read-only')) };
    await expect(deleteAllData(dbs.write, stuck, photoStore)).rejects.toMatchObject({
      name: 'AppError',
      message: expect.stringMatching(/deleted.*copy.*not removed.*try again/i),
    });
    expect(await counts(dbs)).toEqual([0, 0, 0]);
    expect(existsSync(opener.copyPath)).toBe(true);
  });

  it('T-DATA-009: with no copy, or only some of its files, delete all succeeds', async () => {
    await expect(deleteAllData(dbs.write, opener, photoStore)).resolves.toBeUndefined();
    writeFileSync(`${opener.copyPath}-wal`, 'old damaged text');
    await expect(deleteAllData(dbs.write, opener, photoStore)).resolves.toBeUndefined();
    expect(existsSync(`${opener.copyPath}-wal`)).toBe(false);
  });
});
