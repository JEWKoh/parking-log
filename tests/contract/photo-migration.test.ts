import { parsePhotoRow } from '@/features/photos/rows';
import { MIGRATIONS, openDatabases, runMigrations } from '@/shared/db';
import type { Database } from '@/shared/db/types';

import {
  createNodeSqliteDatabase,
  createNodeSqliteOpener,
  failingAfter,
  makeTempDatabasePath,
  openTestDatabases,
  type TestDatabases,
} from '../helpers/node-sqlite-db';

const NOW = '2026-06-01T09:00:00.000Z';

async function userVersion(db: Database): Promise<number> {
  const row = await db.getFirst('PRAGMA user_version');
  return Number(row ? Object.values(row)[0] : -1);
}

async function tableNames(db: Database): Promise<string[]> {
  const rows = await db.getAll("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name");
  return rows.map((row) => String(row.name));
}

async function seedRecords(db: Database): Promise<void> {
  await db.run('INSERT INTO building (id, name, is_home, created_at) VALUES (?, ?, 1, ?)', ['b-1', 'Mall One', NOW]);
  await db.run('INSERT INTO building_zone (id, building_id, name, created_at) VALUES (?, ?, ?, ?)', ['z-1', 'b-1', 'Green Zone', NOW]);
  for (const [id, date] of [['p-1', '2026-05-20'], ['p-2', '2026-06-10']] as const) {
    await db.run(
      'INSERT INTO parking (id, building_id, zone_id, level, lot_number, parked_on, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, 'b-1', 'z-1', 'B2', 'A-12', date, NOW],
    );
  }
}

describe('migration 2 (photos)', () => {
  let temp: ReturnType<typeof makeTempDatabasePath>;

  beforeEach(() => {
    temp = makeTempDatabasePath();
  });

  afterEach(() => {
    temp.remove();
  });

  it('T-DB-030: the migration list has versions 1, 2 and 3 and a new database ends at user_version 3 with the photo table and index', async () => {
    expect(MIGRATIONS.map((m) => m.version)).toEqual([1, 2, 3]);
    const dbs: TestDatabases = await openTestDatabases();
    try {
      expect(await userVersion(dbs.write)).toBe(3);
      expect(await tableNames(dbs.write)).toEqual(['building', 'building_memory', 'building_zone', 'parking', 'parking_photo']);
      const indexes = await dbs.write.getAll("SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'parking_photo'");
      expect(indexes.map((i) => i.name)).toContain('parking_photo_added_idx');
      const strict = await dbs.write.getAll('PRAGMA table_list');
      expect(strict.find((t) => t.name === 'parking_photo')?.strict).toBe(1);
    } finally {
      await dbs.cleanup();
    }
  });

  it('T-DB-031: a database at user_version 1 with records is upgraded and keeps every record', async () => {
    const db = createNodeSqliteDatabase(temp.path);
    await runMigrations(db, MIGRATIONS.filter((m) => m.version === 1));
    await seedRecords(db);
    expect(await userVersion(db)).toBe(1);
    await db.close();

    const databases = await openDatabases(createNodeSqliteOpener(temp.path));
    try {
      expect(await userVersion(databases.write)).toBe(3);
      expect((await databases.write.getAll('SELECT id FROM parking ORDER BY id')).map((r) => r.id)).toEqual(['p-1', 'p-2']);
      expect(await databases.write.getAll('SELECT name FROM building')).toEqual([{ name: 'Mall One' }]);
      expect(await databases.write.getAll('SELECT name FROM building_zone')).toEqual([{ name: 'Green Zone' }]);
      expect(await databases.write.getAll('SELECT * FROM parking_photo')).toEqual([]);
    } finally {
      await databases.close();
    }
  });

  it('T-DB-032: a failing migration 2 keeps user_version 1, the records and no photo table', async () => {
    const db = createNodeSqliteDatabase(temp.path);
    await runMigrations(db, MIGRATIONS.filter((m) => m.version === 1));
    await seedRecords(db);

    await expect(runMigrations(failingAfter(db, 1), MIGRATIONS)).rejects.toThrow('The saved data could not be updated. Nothing was changed.');
    expect(await userVersion(db)).toBe(1);
    expect(await tableNames(db)).toEqual(['building', 'building_zone', 'parking']);
    expect(await db.getAll('SELECT id FROM parking ORDER BY id')).toHaveLength(2);
    await db.close();
  });

  it('T-DB-033: the database refuses a bad position, a bad date, a repeated file name and an unknown parking, and removes photo rows with their parking', async () => {
    const dbs = await openTestDatabases();
    try {
      await seedRecords(dbs.write);
      const add = (parkingId: string, position: number, fileName: string, addedOn: string) =>
        dbs.write.run('INSERT INTO parking_photo (parking_id, position, file_name, added_on) VALUES (?, ?, ?, ?)', [
          parkingId,
          position,
          fileName,
          addedOn,
        ]);
      await add('p-1', 1, 'id-1.jpg', '2026-06-10');
      await expect(add('p-1', 4, 'id-2.jpg', '2026-06-10')).rejects.toThrow();
      await expect(add('p-1', 0, 'id-2.jpg', '2026-06-10')).rejects.toThrow();
      await expect(add('p-1', 2, 'id-2.jpg', '10 June')).rejects.toThrow();
      await expect(add('p-2', 1, 'id-1.jpg', '2026-06-10')).rejects.toThrow();
      await expect(add('p-1', 1, 'id-3.jpg', '2026-06-10')).rejects.toThrow();
      await expect(add('missing', 1, 'id-4.jpg', '2026-06-10')).rejects.toThrow();
      await expect(
        dbs.write.run('INSERT INTO parking_photo (parking_id, position, file_name, added_on) VALUES (?, ?, ?, ?)', ['p-1', 2, 'id-5.jpg', 5]),
      ).rejects.toThrow();

      await dbs.write.run('DELETE FROM parking WHERE id = ?', ['p-1']);
      expect(await dbs.write.getAll('SELECT * FROM parking_photo')).toEqual([]);
    } finally {
      await dbs.cleanup();
    }
  });

  it('T-DB-034: a photo row with a file name that is not a generated name is refused before use', () => {
    const good = { parking_id: 'p-1', position: 1, file_name: 'id-1.jpg', added_on: '2026-06-10' };
    expect(parsePhotoRow(good)).toEqual({ parkingId: 'p-1', position: 1, fileName: 'id-1.jpg', addedOn: '2026-06-10' });
    for (const bad of [
      { ...good, file_name: '../../databases/parking-log.db' },
      { ...good, position: 4 },
      { ...good, added_on: 'yesterday' },
      { ...good, parking_id: null },
    ]) {
      expect(() => parsePhotoRow(bad)).toThrow();
    }
  });
});
