import { createExpoSqliteOpener, DATABASE_NAME } from '@/shared/db/expo-sqlite-adapter';

const COPY_NAME = 'parking-log-damaged-copy.db';

/**
 * A small model of expo-sqlite's file behaviour, taken from its native source:
 * - openDatabaseAsync creates an empty main file when none exists.
 * - deleteDatabaseAsync throws "Database '<name>' not found" when the main file is missing, before it
 *   touches -journal, -wal or -shm. Otherwise it removes the main file and the three sidecars.
 */
const mockDisk = {
  files: new Set<string>(),
  tables: new Map<string, number>(),
  unreadable: new Set<string>(),
  deleteError: null as Error | null,
  backupError: null as Error | null,
  backupLeavesTables: false,
};

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(async (name: string) => {
    mockDisk.files.add(name);
    return {
      getFirstAsync: async () => {
        if (mockDisk.unreadable.has(name)) throw new Error('file is not a database');
        return { n: mockDisk.tables.get(name) ?? 0 };
      },
      closeAsync: async () => undefined,
      name,
    };
  }),
  deleteDatabaseAsync: jest.fn(async (name: string) => {
    if (mockDisk.deleteError) throw mockDisk.deleteError;
    if (!mockDisk.files.has(name)) throw new Error(`Database '${name}' not found`);
    for (const file of [name, `${name}-journal`, `${name}-wal`, `${name}-shm`]) mockDisk.files.delete(file);
    mockDisk.tables.delete(name);
  }),
  backupDatabaseAsync: jest.fn(async ({ destDatabase }: { destDatabase: { name: string } }) => {
    if (mockDisk.backupLeavesTables) mockDisk.tables.set(destDatabase.name, 3);
    if (mockDisk.backupError) throw mockDisk.backupError;
    mockDisk.tables.set(destDatabase.name, 3);
  }),
}));

beforeEach(() => {
  mockDisk.files.clear();
  mockDisk.tables.clear();
  mockDisk.unreadable.clear();
  mockDisk.deleteError = null;
  mockDisk.backupError = null;
  mockDisk.backupLeavesTables = false;
});

function sidecars(name: string): string[] {
  return [`${name}-journal`, `${name}-wal`, `${name}-shm`];
}

describe('the expo-sqlite opener', () => {
  it.each([
    ['database', DATABASE_NAME, 'removeDatabase' as const],
    ['damaged copy', COPY_NAME, 'removeDamagedCopy' as const],
  ])('T-DB-026: with the %s file missing, its -journal, -wal and -shm files are still removed', async (_label, name, method) => {
    for (const file of sidecars(name)) mockDisk.files.add(file);

    await createExpoSqliteOpener()[method]();

    expect([...mockDisk.files].filter((file) => file.startsWith(name))).toEqual([]);
  });

  it('T-DB-026: removing files that do not exist at all succeeds and leaves nothing behind', async () => {
    const opener = createExpoSqliteOpener();
    await opener.removeDatabase();
    await opener.removeDamagedCopy();
    expect([...mockDisk.files]).toEqual([]);
  });

  it('T-DB-027: a file that is in use is reported, not treated as removed', async () => {
    mockDisk.files.add(DATABASE_NAME);
    mockDisk.deleteError = new Error('Unable to delete database: currently open');

    await expect(createExpoSqliteOpener().removeDatabase()).rejects.toThrow(/currently open/);
    expect(mockDisk.files.has(DATABASE_NAME)).toBe(true);
  });

  it('T-DB-027: an error that is not "not found" is thrown for the copy as well', async () => {
    mockDisk.files.add(COPY_NAME);
    mockDisk.deleteError = new Error('disk I/O error');
    await expect(createExpoSqliteOpener().removeDamagedCopy()).rejects.toThrow(/disk I\/O/);
  });

  it('T-DB-028: a backup that fails part way leaves no copy file', async () => {
    mockDisk.files.add(DATABASE_NAME);
    mockDisk.backupLeavesTables = true;
    mockDisk.backupError = new Error('backup failed');
    const opener = createExpoSqliteOpener();

    expect(await opener.keepCopyOfDamagedFile()).toBe(false);

    expect(mockDisk.files.has(COPY_NAME)).toBe(false);
    expect(await opener.damagedCopyExists()).toBe(false);
  });

  it('T-DB-028: a successful backup is kept and counts as an existing copy', async () => {
    mockDisk.files.add(DATABASE_NAME);
    const opener = createExpoSqliteOpener();
    expect(await opener.keepCopyOfDamagedFile()).toBe(true);
    expect(await opener.damagedCopyExists()).toBe(true);
  });

  it('T-DB-029: the existence check says no for an empty file, yes for tables and yes for an unreadable file', async () => {
    const opener = createExpoSqliteOpener();
    expect(await opener.damagedCopyExists()).toBe(false);

    mockDisk.tables.set(COPY_NAME, 4);
    expect(await opener.damagedCopyExists()).toBe(true);

    mockDisk.tables.delete(COPY_NAME);
    mockDisk.unreadable.add(COPY_NAME);
    expect(await opener.damagedCopyExists()).toBe(true);
  });
});
