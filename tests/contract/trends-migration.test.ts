import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { parseMemoryRow, parseVisitRow } from '@/features/trends/rows';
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
  await db.run('INSERT INTO building (id, name, is_home, created_at) VALUES (?, ?, 0, ?)', ['b-2', 'Harbour Tower', NOW]);
  await db.run('INSERT INTO building_zone (id, building_id, name, created_at) VALUES (?, ?, ?, ?)', ['z-1', 'b-1', 'Green Zone', NOW]);
  for (const [id, date] of [['p-1', '2026-05-20'], ['p-2', '2026-06-10']] as const) {
    await db.run(
      'INSERT INTO parking (id, building_id, zone_id, level, lot_number, parked_on, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, 'b-1', 'z-1', 'B2', 'A-12', date, NOW],
    );
  }
  await db.run('INSERT INTO parking_photo (parking_id, position, file_name, added_on) VALUES (?, ?, ?, ?)', ['p-1', 1, 'id-1.jpg', '2026-05-20']);
}

function addMemory(
  db: Database,
  id: string,
  values: { buildingId?: string; zoneId?: string | null; level?: string; score?: number | string; lastOn?: string } = {},
) {
  return db.run('INSERT INTO building_memory (id, building_id, zone_id, level, score, last_on) VALUES (?, ?, ?, ?, ?, ?)', [
    id,
    values.buildingId ?? 'b-1',
    values.zoneId ?? null,
    values.level ?? 'B2',
    values.score ?? 1,
    values.lastOn ?? '2026-03-01',
  ]);
}

function compact(sql: string): string {
  return sql.replace(/\s+/g, ' ').trim();
}

describe('migration 3 (building memory)', () => {
  let temp: ReturnType<typeof makeTempDatabasePath>;

  beforeEach(() => {
    temp = makeTempDatabasePath();
  });

  afterEach(() => {
    temp.remove();
  });

  it('T-DB-040: a new database ends at user_version 3 with the memory table and index, STRICT, as SPEC.md writes them', async () => {
    expect(MIGRATIONS.map((m) => m.version)).toEqual([1, 2, 3]);
    const spec = readFileSync(join(__dirname, '../../SPEC.md'), 'utf8');
    const block = /### 5\.3 Migration 3[\s\S]*?```sql\n([\s\S]*?)```/.exec(spec);
    expect(block).not.toBeNull();
    expect(compact(MIGRATIONS[2]!.sql)).toBe(compact(block![1]!));

    const dbs: TestDatabases = await openTestDatabases();
    try {
      expect(await userVersion(dbs.write)).toBe(3);
      expect(await tableNames(dbs.write)).toEqual(['building', 'building_memory', 'building_zone', 'parking', 'parking_photo']);
      const indexes = await dbs.write.getAll("SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'building_memory'");
      expect(indexes.map((i) => i.name)).toContain('building_memory_level_idx');
      const table = (await dbs.write.getAll('PRAGMA table_list')).find((t) => t.name === 'building_memory');
      expect(table?.strict).toBe(1);
    } finally {
      await dbs.cleanup();
    }
  });

  it('T-DB-041: a database at user_version 2 with records and photos is upgraded and keeps every record', async () => {
    const db = createNodeSqliteDatabase(temp.path);
    await runMigrations(db, MIGRATIONS.filter((m) => m.version <= 2));
    await seedRecords(db);
    expect(await userVersion(db)).toBe(2);
    await db.close();

    const databases = await openDatabases(createNodeSqliteOpener(temp.path));
    try {
      expect(await userVersion(databases.write)).toBe(3);
      expect((await databases.write.getAll('SELECT id FROM parking ORDER BY id')).map((r) => r.id)).toEqual(['p-1', 'p-2']);
      expect((await databases.write.getAll('SELECT name FROM building ORDER BY name')).map((r) => r.name)).toEqual(['Harbour Tower', 'Mall One']);
      expect(await databases.write.getAll('SELECT file_name FROM parking_photo')).toEqual([{ file_name: 'id-1.jpg' }]);
      expect(await databases.write.getAll('SELECT * FROM building_memory')).toEqual([]);
    } finally {
      await databases.close();
    }
  });

  it('T-DB-042: a failing migration 3 keeps user_version 2, the records and no memory table', async () => {
    const db = createNodeSqliteDatabase(temp.path);
    await runMigrations(db, MIGRATIONS.filter((m) => m.version <= 2));
    await seedRecords(db);

    await expect(runMigrations(failingAfter(db, 1), MIGRATIONS)).rejects.toThrow('The saved data could not be updated. Nothing was changed.');
    expect(await userVersion(db)).toBe(2);
    expect(await tableNames(db)).toEqual(['building', 'building_zone', 'parking', 'parking_photo']);
    expect(await db.getAll('SELECT id FROM parking ORDER BY id')).toHaveLength(2);
    await db.close();
  });

  describe('constraints', () => {
    let dbs: TestDatabases;

    beforeEach(async () => {
      dbs = await openTestDatabases();
      await seedRecords(dbs.write);
    });

    afterEach(async () => {
      await dbs.cleanup();
    });

    it('T-DB-043: the database refuses a score outside 0.5 to 5, a bad date, a bad level and a wrong type', async () => {
      await addMemory(dbs.write, 'm-ok', { score: 0.5 });
      await addMemory(dbs.write, 'm-top', { level: 'B3', score: 5 });
      await expect(addMemory(dbs.write, 'm-1', { level: 'B4', score: 0.49 })).rejects.toThrow();
      await expect(addMemory(dbs.write, 'm-2', { level: 'B4', score: 5.01 })).rejects.toThrow();
      await expect(addMemory(dbs.write, 'm-3', { level: 'B4', lastOn: '1 March' })).rejects.toThrow();
      await expect(addMemory(dbs.write, 'm-4', { level: '' })).rejects.toThrow();
      await expect(addMemory(dbs.write, 'm-5', { level: 'X'.repeat(21) })).rejects.toThrow();
      await expect(addMemory(dbs.write, 'm-6', { level: 'B4', score: 'high' })).rejects.toThrow();
      await expect(addMemory(dbs.write, 'm-7', { buildingId: 'missing', level: 'B4' })).rejects.toThrow();
      expect(await dbs.write.getAll('SELECT id FROM building_memory ORDER BY id')).toEqual([{ id: 'm-ok' }, { id: 'm-top' }]);
    });

    it('T-DB-044: one building holds a level once per zone, and a missing zone counts as one zone', async () => {
      await addMemory(dbs.write, 'm-1', { level: 'B2' });
      await expect(addMemory(dbs.write, 'm-2', { level: 'B2' })).rejects.toThrow();
      await addMemory(dbs.write, 'm-3', { level: 'B2', zoneId: 'z-1' });
      await expect(addMemory(dbs.write, 'm-4', { level: 'B2', zoneId: 'z-1' })).rejects.toThrow();
      await addMemory(dbs.write, 'm-5', { level: 'B2', buildingId: 'b-2' });
      expect(await dbs.write.getAll('SELECT id FROM building_memory ORDER BY id')).toEqual([{ id: 'm-1' }, { id: 'm-3' }, { id: 'm-5' }]);
    });

    it('T-DB-045: deleting a zone or a building removes its memory rows', async () => {
      await addMemory(dbs.write, 'm-1', { level: 'B2', zoneId: 'z-1' });
      await addMemory(dbs.write, 'm-2', { level: 'B3' });
      await addMemory(dbs.write, 'm-3', { level: 'B2', buildingId: 'b-2' });
      await dbs.write.run('DELETE FROM parking');
      await dbs.write.run('DELETE FROM building_zone WHERE id = ?', ['z-1']);
      expect(await dbs.write.getAll('SELECT id FROM building_memory ORDER BY id')).toEqual([{ id: 'm-2' }, { id: 'm-3' }]);

      await dbs.write.run('DELETE FROM building WHERE id = ?', ['b-2']);
      expect(await dbs.write.getAll('SELECT id FROM building_memory ORDER BY id')).toEqual([{ id: 'm-2' }]);
    });

    it('T-DB-046: a memory row cannot name a zone of another building', async () => {
      await expect(addMemory(dbs.write, 'm-1', { buildingId: 'b-2', zoneId: 'z-1' })).rejects.toThrow();
      expect(await dbs.write.getAll('SELECT id FROM building_memory')).toEqual([]);
    });
  });

  it('T-DB-047: rows read for trends are checked before use', () => {
    const memory = {
      building_id: 'b-1',
      building_name: 'Mall One',
      is_home: 1,
      zone_id: null,
      zone_name: null,
      level: 'B2',
      score: 1.8,
      last_on: '2026-03-01',
    };
    expect(parseMemoryRow(memory)).toEqual({
      buildingId: 'b-1',
      buildingName: 'Mall One',
      isHome: true,
      zoneId: null,
      zoneName: null,
      level: 'B2',
      score: 1.8,
      lastOn: '2026-03-01',
    });
    const visit = {
      id: 'p-1',
      building_id: 'b-1',
      building_name: 'Mall One',
      is_home: 0,
      zone_id: 'z-1',
      zone_name: 'Green Zone',
      level: '3A',
      parked_on: '2026-06-10',
      created_at: NOW,
    };
    expect(parseVisitRow(visit)).toMatchObject({ id: 'p-1', isHome: false, zoneId: 'z-1', zoneName: 'Green Zone', level: '3A' });

    for (const bad of [{ ...memory, score: 9 }, { ...memory, score: 0.1 }, { ...memory, level: null }, { ...memory, last_on: 'March' }, { ...memory, is_home: 2 }, { ...memory, score: 'high' }]) {
      expect(() => parseMemoryRow(bad)).toThrow();
    }
    for (const bad of [{ ...visit, parked_on: 'yesterday' }, { ...visit, level: '' }, { ...visit, id: null }, { ...visit, is_home: 'yes' }]) {
      expect(() => parseVisitRow(bad)).toThrow();
    }
  });
});
