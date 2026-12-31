import { readFileSync, writeFileSync, existsSync } from 'node:fs';

import { MIGRATIONS, openDatabases, runMigrations, startAgain } from '@/shared/db';
import type { ConnectionRole, Database, DatabaseOpener } from '@/shared/db/types';

import {
  createNodeSqliteOpener,
  makeTempDatabasePath,
  openTestDatabases,
  withStatementLog,
  type TestDatabases,
} from '../helpers/node-sqlite-db';

const NOW = '2026-06-01T09:00:00.000Z';

async function addBuilding(db: Database, id: string, name: string, isHome = 0): Promise<void> {
  await db.run('INSERT INTO building (id, name, is_home, created_at) VALUES (?, ?, ?, ?)', [id, name, isHome, NOW]);
}

async function addZone(db: Database, id: string, buildingId: string, name: string): Promise<void> {
  await db.run('INSERT INTO building_zone (id, building_id, name, created_at) VALUES (?, ?, ?, ?)', [id, buildingId, name, NOW]);
}

async function addParking(
  db: Database,
  values: { id?: string; buildingId?: string; zoneId?: string | null; level?: string; lot?: string; date?: string },
): Promise<void> {
  await db.run(
    'INSERT INTO parking (id, building_id, zone_id, level, lot_number, parked_on, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [
      values.id ?? 'p-1',
      values.buildingId ?? 'b-1',
      values.zoneId ?? null,
      values.level ?? 'B2',
      values.lot ?? 'A-12',
      values.date ?? '2026-06-10',
      NOW,
    ],
  );
}

async function pragma(db: Database, name: string): Promise<number | string | null> {
  const row = await db.getFirst(`PRAGMA ${name}`);
  return row ? Object.values(row)[0] ?? null : null;
}

describe('database (node:sqlite behind the app Database interface)', () => {
  let dbs: TestDatabases;

  beforeEach(async () => {
    dbs = await openTestDatabases();
  });

  afterEach(async () => {
    await dbs.cleanup();
  });

  it('T-DB-001: a new database gets the five tables, the indexes and user_version 3', async () => {
    const tables = await dbs.write.getAll(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
    );
    expect(tables.map((t) => t.name)).toEqual(['building', 'building_memory', 'building_zone', 'parking', 'parking_photo']);
    const indexes = await dbs.write.getAll(
      "SELECT name FROM sqlite_master WHERE type = 'index' AND sql IS NOT NULL ORDER BY name",
    );
    expect(indexes.map((i) => i.name)).toEqual([
      'building_memory_level_idx',
      'building_one_home_idx',
      'parking_building_idx',
      'parking_date_idx',
      'parking_photo_added_idx',
    ]);
    expect(await pragma(dbs.write, 'user_version')).toBe(3);
  });

  it('T-DB-002: opening an up-to-date database runs no migration and keeps the data', async () => {
    await addBuilding(dbs.write, 'b-1', 'Mall One');
    const logged = withStatementLog(dbs.write);
    await runMigrations(logged.db);
    expect(logged.statements.filter((s) => /CREATE|ALTER|DROP/i.test(s))).toEqual([]);

    const second = await openDatabases(createNodeSqliteOpener(dbs.path));
    const rows = await second.read.getAll('SELECT name FROM building');
    expect(rows.map((r) => r.name)).toEqual(['Mall One']);
    expect(await pragma(second.write, 'user_version')).toBe(3);
    await second.close();
  });

  it('T-DB-003: a failing migration step leaves the old tables, rows and user_version intact', async () => {
    await addBuilding(dbs.write, 'b-1', 'Mall One');
    const failing = {
      version: 4,
      sql: 'CREATE TABLE extra_table (id TEXT) STRICT; INSERT INTO table_that_is_missing VALUES (1);',
    };

    let message = '';
    await runMigrations(dbs.write, [...MIGRATIONS, failing]).catch((error: unknown) => {
      message = error instanceof Error ? error.message : String(error);
    });

    expect(message).not.toBe('');
    expect(message).not.toMatch(/table_that_is_missing|INSERT|SQLITE/i);
    expect(await pragma(dbs.write, 'user_version')).toBe(3);
    const extra = await dbs.write.getAll("SELECT name FROM sqlite_master WHERE name = 'extra_table'");
    expect(extra).toEqual([]);
    expect((await dbs.write.getAll('SELECT name FROM building')).map((r) => r.name)).toEqual(['Mall One']);
  });

  it('T-DB-004: both connections report foreign_keys on and trusted_schema off', async () => {
    for (const db of [dbs.write, dbs.read]) {
      expect(await pragma(db, 'foreign_keys')).toBe(1);
      expect(await pragma(db, 'trusted_schema')).toBe(0);
    }
  });

  it('T-DB-005: the write connection reports secure_delete on', async () => {
    expect(await pragma(dbs.write, 'secure_delete')).toBe(1);
  });

  it('T-DB-006: an insert on the read connection fails and changes nothing', async () => {
    expect(await pragma(dbs.read, 'query_only')).toBe(1);
    await expect(
      dbs.read.run('INSERT INTO building (id, name, is_home, created_at) VALUES (?, ?, 0, ?)', ['b-1', 'Mall One', NOW]),
    ).rejects.toThrow();
    expect(await dbs.write.getAll('SELECT id FROM building')).toEqual([]);
  });

  it('T-DB-007: every table is STRICT and a wrong type is refused', async () => {
    const list = await dbs.write.getAll('PRAGMA table_list');
    const mine = list.filter((t) => ['building', 'building_zone', 'parking'].includes(String(t.name)));
    expect(mine).toHaveLength(3);
    expect(mine.map((t) => t.strict)).toEqual([1, 1, 1]);
    await expect(
      dbs.write.run('INSERT INTO building (id, name, is_home, created_at) VALUES (?, ?, ?, ?)', ['b-1', 'Mall One', 'yes', NOW]),
    ).rejects.toThrow();
  });

  it('T-DB-008: untrimmed, over-long and badly shaped values are refused by CHECK constraints', async () => {
    await addBuilding(dbs.write, 'b-1', 'Mall One');
    await expect(addBuilding(dbs.write, 'b-2', ' Padded')).rejects.toThrow();
    await expect(addBuilding(dbs.write, 'b-3', '')).rejects.toThrow();
    await expect(addBuilding(dbs.write, 'b-4', 'N'.repeat(81))).rejects.toThrow();
    await addBuilding(dbs.write, 'b-5', 'N'.repeat(80));
    await expect(addZone(dbs.write, 'z-1', 'b-1', 'Z'.repeat(31))).rejects.toThrow();
    await expect(addParking(dbs.write, { level: '' })).rejects.toThrow();
    await expect(addParking(dbs.write, { level: 'L'.repeat(21) })).rejects.toThrow();
    await expect(addParking(dbs.write, { lot: ' A-12' })).rejects.toThrow();
    await expect(addParking(dbs.write, { date: '2026/06/10' })).rejects.toThrow();
    await expect(addParking(dbs.write, { date: '2026-6-10' })).rejects.toThrow();
    await addParking(dbs.write, { date: '2026-06-10' });
  });

  it('T-DB-010: a change of several rows that fails half way leaves no partial change', async () => {
    await addBuilding(dbs.write, 'b-1', 'Mall One');
    await expect(
      dbs.write.transaction(async () => {
        await addBuilding(dbs.write, 'b-2', 'Harbour Tower');
        await addBuilding(dbs.write, 'b-3', 'mall one');
      }),
    ).rejects.toThrow();
    expect((await dbs.write.getAll('SELECT id FROM building ORDER BY id')).map((r) => r.id)).toEqual(['b-1']);
  });

  it('T-BLD-007: the database refuses two building names that differ only by case', async () => {
    await addBuilding(dbs.write, 'b-1', 'Mall One');
    await expect(addBuilding(dbs.write, 'b-2', 'MALL ONE')).rejects.toThrow();
  });

  it('T-ZONE-006: the database refuses a duplicate zone name inside one building', async () => {
    await addBuilding(dbs.write, 'b-1', 'Mall One');
    await addBuilding(dbs.write, 'b-2', 'Harbour Tower');
    await addZone(dbs.write, 'z-1', 'b-1', 'Green Zone');
    await expect(addZone(dbs.write, 'z-2', 'b-1', 'green zone')).rejects.toThrow();
    await addZone(dbs.write, 'z-3', 'b-2', 'Green Zone');
  });

  it('T-HOME-002: the database refuses two Home buildings', async () => {
    await addBuilding(dbs.write, 'b-1', 'Mall One', 1);
    await expect(addBuilding(dbs.write, 'b-2', 'Harbour Tower', 1)).rejects.toThrow();
    await addBuilding(dbs.write, 'b-3', 'Garden Court', 0);
  });

  it('T-PARK-009: the database refuses a parking whose building does not exist', async () => {
    await expect(addParking(dbs.write, { buildingId: 'missing' })).rejects.toThrow();
  });

  it('T-ZONE-015: the database refuses a parking whose zone belongs to another building', async () => {
    await addBuilding(dbs.write, 'b-1', 'Mall One');
    await addBuilding(dbs.write, 'b-2', 'Harbour Tower');
    await addZone(dbs.write, 'z-2', 'b-2', 'Blue Zone');
    await expect(addParking(dbs.write, { buildingId: 'b-1', zoneId: 'z-2' })).rejects.toThrow();
    await addParking(dbs.write, { buildingId: 'b-2', zoneId: 'z-2' });
  });

  it('T-PARK-012: the database refuses a lot number over 20 characters', async () => {
    await addBuilding(dbs.write, 'b-1', 'Mall One');
    await expect(addParking(dbs.write, { lot: 'L'.repeat(21) })).rejects.toThrow();
    await addParking(dbs.write, { lot: 'L'.repeat(20) });
  });
});

describe('damaged database file', () => {
  it('T-DB-009: a damaged file is copied, reported as E_DB_DAMAGED and left in place', async () => {
    const temp = makeTempDatabasePath();
    try {
      const opener = createNodeSqliteOpener(temp.path);
      const first = await openDatabases(opener);
      for (let i = 0; i < 300; i += 1) {
        await addBuilding(first.write, `b-${i}`, `Building number ${i} ${'x'.repeat(60)}`);
      }
      await first.close();

      const bytes = readFileSync(temp.path);
      const damaged = Buffer.from(bytes);
      damaged.fill(0xff, 4096, 4096 * 3);
      writeFileSync(temp.path, damaged);

      await expect(openDatabases(opener)).rejects.toMatchObject({ code: 'E_DB_DAMAGED' });

      expect(opener.copies).toBe(1);
      expect(existsSync(opener.copyPath)).toBe(true);
      expect(readFileSync(opener.copyPath).equals(damaged)).toBe(true);
      expect(readFileSync(temp.path).equals(damaged)).toBe(true);
    } finally {
      temp.remove();
    }
  });

  it('T-DB-009: a plain database with no problem is opened without keeping a copy', async () => {
    const temp = makeTempDatabasePath();
    try {
      const opener = createNodeSqliteOpener(temp.path);
      const databases = await openDatabases(opener);
      await databases.close();
      expect(opener.copies).toBe(0);
          } finally {
      temp.remove();
    }
  });
});

describe('opening failures', () => {
  async function damagedFile(path: string, opener: DatabaseOpener): Promise<void> {
    const first = await openDatabases(opener);
    for (let i = 0; i < 300; i += 1) {
      await addBuilding(first.write, `b-${i}`, `Building number ${i} ${'x'.repeat(60)}`);
    }
    await first.close();
    const damaged = Buffer.from(readFileSync(path));
    damaged.fill(0xff, 4096, 4096 * 3);
    writeFileSync(path, damaged);
  }

  /** An opener that counts closes and can refuse an open or a statement. */
  function trackedOpener(
    inner: DatabaseOpener,
    refuse: { open?: ConnectionRole; statement?: string },
  ): { opener: DatabaseOpener; closed: Database[]; opened: Database[] } {
    const closed: Database[] = [];
    const opened: Database[] = [];
    const opener: DatabaseOpener = {
      async open(role) {
        if (refuse.open === role) throw new Error('disk full');
        const db = await inner.open(role);
        const tracked: Database = {
          ...db,
          execBatch(sql) {
            if (refuse.statement && sql.includes(refuse.statement)) return Promise.reject(new Error('refused'));
            return db.execBatch(sql);
          },
          async close() {
            closed.push(tracked);
            await db.close();
          },
        };
        opened.push(tracked);
        return tracked;
      },
      keepCopyOfDamagedFile: () => inner.keepCopyOfDamagedFile(),
      damagedCopyExists: () => inner.damagedCopyExists(),
      removeDatabase: () => inner.removeDatabase(),
      removeDamagedCopy: () => inner.removeDamagedCopy(),
    };
    return { opener, closed, opened };
  }

  it('T-DB-012: a failing open that is not a failed quick_check is not reported as damage and keeps no copy', async () => {
    const temp = makeTempDatabasePath();
    try {
      const inner = createNodeSqliteOpener(temp.path);
      const { opener } = trackedOpener(inner, { open: 'write' });
      const result = await openDatabases(opener).catch((error: unknown) => error);
      expect(result).toBeInstanceOf(Error);
      expect(result).not.toMatchObject({ code: 'E_DB_DAMAGED' });
      expect(inner.copies).toBe(0);
      expect(existsSync(inner.copyPath)).toBe(false);
    } finally {
      temp.remove();
    }
  });

  it('T-DB-013: when the copy cannot be made the message does not say a copy was kept', async () => {
    const temp = makeTempDatabasePath();
    try {
      const inner = createNodeSqliteOpener(temp.path);
      await damagedFile(temp.path, inner);
      const opener: DatabaseOpener = { ...inner, open: (role) => inner.open(role), keepCopyOfDamagedFile: () => Promise.resolve(false) };
      const error = await openDatabases(opener).catch((caught: unknown) => caught);
      expect(error).toMatchObject({ code: 'E_DB_DAMAGED' });
      const message = (error as Error).message;
      expect(message).not.toMatch(/a copy was kept/i);
      expect(message).toMatch(/no copy/i);
      expect(message).toMatch(/nothing was deleted/i);
    } finally {
      temp.remove();
    }
  });

  it('T-DB-014: when the read connection cannot be opened the write connection is closed', async () => {
    const temp = makeTempDatabasePath();
    try {
      const { opener, closed, opened } = trackedOpener(createNodeSqliteOpener(temp.path), { open: 'read' });
      await expect(openDatabases(opener)).rejects.toThrow('disk full');
      expect(opened).toHaveLength(1);
      expect(closed).toEqual(opened);
    } finally {
      temp.remove();
    }
  });

  it('T-DB-015: when the write connection settings fail the write connection is closed', async () => {
    const temp = makeTempDatabasePath();
    try {
      const { opener, closed, opened } = trackedOpener(createNodeSqliteOpener(temp.path), {
        statement: 'journal_mode',
      });
      await expect(openDatabases(opener)).rejects.toThrow('refused');
      expect(opened).toHaveLength(1);
      expect(closed).toEqual(opened);
    } finally {
      temp.remove();
    }
  });

  /** Writes the copy and its -wal and -shm files, so a test can see what is removed. */
  function writeCopyFiles(opener: { copyPath: string }, text = 'EARLIER COPY'): string[] {
    const files = [opener.copyPath, `${opener.copyPath}-wal`, `${opener.copyPath}-shm`];
    for (const file of files) writeFileSync(file, text);
    return files;
  }

  it('T-DB-016: an existing damaged copy is not replaced on a later launch', async () => {
    const temp = makeTempDatabasePath();
    try {
      const inner = createNodeSqliteOpener(temp.path);
      await damagedFile(temp.path, inner);
      writeFileSync(inner.copyPath, 'EARLIER COPY');
      await expect(openDatabases(inner)).rejects.toMatchObject({ code: 'E_DB_DAMAGED' });
      expect(inner.copies).toBe(0);
      expect(readFileSync(inner.copyPath, 'utf8')).toBe('EARLIER COPY');
    } finally {
      temp.remove();
    }
  });

  it('T-DB-017: Start again removes the damaged file and its copy and a new empty database opens', async () => {
    const temp = makeTempDatabasePath();
    try {
      const inner = createNodeSqliteOpener(temp.path);
      await damagedFile(temp.path, inner);
      await expect(openDatabases(inner)).rejects.toMatchObject({ code: 'E_DB_DAMAGED' });
      const sidecars = [`${temp.path}-wal`, `${temp.path}-shm`];
      for (const file of sidecars) writeFileSync(file, 'old');
      expect(existsSync(inner.copyPath)).toBe(true);

      await startAgain(inner);

      for (const file of [temp.path, ...sidecars, inner.copyPath]) expect(existsSync(file)).toBe(false);
      const fresh = await openDatabases(inner);
      try {
        const rows = await fresh.write.getAll('SELECT id FROM building');
        expect(rows).toEqual([]);
      } finally {
        await fresh.close();
      }
    } finally {
      temp.remove();
    }
  });

  it('T-DB-018: when the damaged file cannot be removed Start again reports it and keeps the copy', async () => {
    const temp = makeTempDatabasePath();
    try {
      const inner = createNodeSqliteOpener(temp.path);
      await damagedFile(temp.path, inner);
      await expect(openDatabases(inner)).rejects.toMatchObject({ code: 'E_DB_DAMAGED' });
      const before = readFileSync(temp.path);
      const opener: DatabaseOpener = { ...inner, removeDatabase: () => Promise.reject(new Error('locked')) };

      await expect(startAgain(opener)).rejects.toMatchObject({
        name: 'AppError',
        message: expect.stringMatching(/could not be removed/i),
      });
      expect(readFileSync(temp.path).equals(before)).toBe(true);
      expect(existsSync(inner.copyPath)).toBe(true);
    } finally {
      temp.remove();
    }
  });

  it('T-DB-024: when the copy cannot be removed after the database was, Start again reports E_DB_DAMAGED so the app does not open', async () => {
    const temp = makeTempDatabasePath();
    try {
      const inner = createNodeSqliteOpener(temp.path);
      await damagedFile(temp.path, inner);
      await expect(openDatabases(inner)).rejects.toMatchObject({ code: 'E_DB_DAMAGED' });
      const opener: DatabaseOpener = { ...inner, removeDamagedCopy: () => Promise.reject(new Error('read-only')) };

      await expect(startAgain(opener)).rejects.toMatchObject({
        name: 'AppError',
        code: 'E_DB_DAMAGED',
        message: expect.stringMatching(/could not be removed/i),
      });
      // The database file is gone and the copy is still on disk. Nothing may open a new database over it
      // without the user seeing this message, so the error must not be a plain failure.
      expect(existsSync(temp.path)).toBe(false);
      expect(existsSync(inner.copyPath)).toBe(true);
    } finally {
      temp.remove();
    }
  });

  it('T-DB-024: when the database cannot be removed the error stays a plain failure and nothing else is removed', async () => {
    const temp = makeTempDatabasePath();
    try {
      const inner = createNodeSqliteOpener(temp.path);
      await damagedFile(temp.path, inner);
      await expect(openDatabases(inner)).rejects.toMatchObject({ code: 'E_DB_DAMAGED' });
      const opener: DatabaseOpener = { ...inner, removeDatabase: () => Promise.reject(new Error('locked')) };

      await expect(startAgain(opener)).rejects.toMatchObject({ code: 'E_VALIDATION' });
      expect(existsSync(inner.copyPath)).toBe(true);
    } finally {
      temp.remove();
    }
  });

  it('T-DB-023: opening again after a failure that is not damage removes and changes no file', async () => {
    const temp = makeTempDatabasePath();
    try {
      const inner = createNodeSqliteOpener(temp.path);
      const first = await openDatabases(inner);
      await addBuilding(first.write, 'b-1', 'Mall One');
      await first.close();
      const copyFiles = writeCopyFiles(inner);
      const before = readFileSync(temp.path);

      // First attempt: the open is refused. Second: quick_check fails for a reason that is not damage.
      let attempts = 0;
      const removals = { database: jest.fn(), copy: jest.fn() };
      const opener: DatabaseOpener = {
        ...inner,
        async open(role) {
          attempts += 1;
          if (attempts === 1) throw new Error('disk full');
          const db = await inner.open(role);
          if (attempts > 2) return db;
          return {
            ...db,
            getAll: (sql, params) =>
              sql.includes('quick_check') ? Promise.reject(new Error('disk I/O error')) : db.getAll(sql, params),
          };
        },
        removeDatabase: () => (removals.database(), inner.removeDatabase()),
        removeDamagedCopy: () => (removals.copy(), inner.removeDamagedCopy()),
      };

      await expect(openDatabases(opener)).rejects.toThrow('disk full');
      await expect(openDatabases(opener)).rejects.toThrow('disk I/O error');
      expect(readFileSync(temp.path).equals(before)).toBe(true);
      const again = await openDatabases(opener);
      try {
        expect(await again.write.getAll('SELECT name FROM building')).toEqual([{ name: 'Mall One' }]);
      } finally {
        await again.close();
      }
      expect(removals.database).not.toHaveBeenCalled();
      expect(removals.copy).not.toHaveBeenCalled();
      for (const file of copyFiles) expect(readFileSync(file, 'utf8')).toBe('EARLIER COPY');
    } finally {
      temp.remove();
    }
  });
});
