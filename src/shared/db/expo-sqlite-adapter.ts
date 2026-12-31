import * as SQLite from 'expo-sqlite';

import type {
  ConnectionRole,
  Database,
  DatabaseOpener,
  SqlParams,
  SqlRow,
} from '@/shared/db/types';

export const DATABASE_NAME = 'parking-log.db';
const DAMAGED_COPY_NAME = 'parking-log-damaged-copy.db';

function bind(params: SqlParams | undefined): SQLite.SQLiteBindParams {
  return params ? [...params] : [];
}

/** The only place that talks to expo-sqlite. */
function wrap(native: SQLite.SQLiteDatabase): Database {
  // Transactions are queued one after another, because a connection has one transaction state.
  let queue: Promise<unknown> = Promise.resolve();
  return {
    async run(sql, params) {
      const result = await native.runAsync(sql, bind(params));
      return { changes: result.changes };
    },
    async getAll(sql, params) {
      return native.getAllAsync<SqlRow>(sql, bind(params));
    },
    async getFirst(sql, params) {
      return (await native.getFirstAsync<SqlRow>(sql, bind(params))) ?? null;
    },
    execBatch(sql) {
      return native.execAsync(sql);
    },
    transaction<T>(work: () => Promise<T>): Promise<T> {
      const result = queue.then(async () => {
        await native.execAsync('BEGIN IMMEDIATE');
        try {
          const value = await work();
          await native.execAsync('COMMIT');
          return value;
        } catch (error) {
          await native.execAsync('ROLLBACK').catch(() => undefined);
          throw error;
        }
      });
      queue = result.catch(() => undefined);
      return result;
    },
    close() {
      return native.closeAsync();
    },
  };
}

function isNotFound(error: unknown): boolean {
  return /not found/i.test(error instanceof Error ? error.message : '');
}

/**
 * deleteDatabaseAsync removes the file and its -journal, -wal and -shm files, but it throws "not found"
 * before touching the sidecars when the main file is missing. In that case an empty main file is created
 * by opening it and the delete is run again, so left-over sidecars go too. Any other error is thrown.
 */
async function removeIfPresent(name: string): Promise<void> {
  try {
    await SQLite.deleteDatabaseAsync(name);
    return;
  } catch (error) {
    if (!isNotFound(error)) throw error;
  }
  const empty = await SQLite.openDatabaseAsync(name, { useNewConnection: true });
  await empty.closeAsync();
  await SQLite.deleteDatabaseAsync(name);
}

export function createExpoSqliteOpener(): DatabaseOpener {
  return {
    async open(_role: ConnectionRole) {
      const native = await SQLite.openDatabaseAsync(DATABASE_NAME, { useNewConnection: true });
      return wrap(native);
    },
    async damagedCopyExists() {
      // Opening a missing file creates an empty one, which has no schema. A file that cannot be
      // read counts as existing, so it is never replaced.
      let copy: SQLite.SQLiteDatabase | null = null;
      try {
        copy = await SQLite.openDatabaseAsync(DAMAGED_COPY_NAME, { useNewConnection: true });
        const row = await copy.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM sqlite_master');
        return Number(row?.n) > 0;
      } catch {
        return true;
      } finally {
        await copy?.closeAsync().catch(() => undefined);
      }
    },
    removeDatabase() {
      return removeIfPresent(DATABASE_NAME);
    },
    removeDamagedCopy() {
      return removeIfPresent(DAMAGED_COPY_NAME);
    },
    async keepCopyOfDamagedFile() {
      // A page-by-page copy beside the original. The original is not changed or removed.
      let source: SQLite.SQLiteDatabase | null = null;
      let target: SQLite.SQLiteDatabase | null = null;
      let copied = false;
      try {
        source = await SQLite.openDatabaseAsync(DATABASE_NAME, { useNewConnection: true });
        target = await SQLite.openDatabaseAsync(DAMAGED_COPY_NAME, { useNewConnection: true });
        await SQLite.backupDatabaseAsync({ sourceDatabase: source, destDatabase: target });
        copied = true;
        return true;
      } catch {
        // The copy is best effort. The damaged file stays where it is either way.
        return false;
      } finally {
        await target?.closeAsync().catch(() => undefined);
        await source?.closeAsync().catch(() => undefined);
        // A failed backup can leave pages behind. Remove them, so the next launch tries again.
        if (!copied) await removeIfPresent(DAMAGED_COPY_NAME).catch(() => undefined);
      }
    },
  };
}
