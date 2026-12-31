import { AppError, DAMAGED_NO_COPY_MESSAGE, START_AGAIN_FAILED_MESSAGE } from '@/shared/errors';

import { isCorruption } from './errors';
import { runMigrations } from './migrations';
import type { Database, DatabaseOpener, Databases } from './types';

export * from './types';
export { MIGRATIONS, runMigrations } from './migrations';

const CHECKPOINT_ATTEMPTS = 5;
const CHECKPOINT_WAIT_MS = 100;

/**
 * PRAGMA wal_checkpoint(TRUNCATE) on a write connection. SQLite reports a blocked checkpoint in
 * the first column (busy = 1) instead of throwing, so the result is read and tried again.
 * Throws when the log still could not be truncated.
 */
export async function checkpoint(db: Database): Promise<void> {
  for (let attempt = 1; attempt <= CHECKPOINT_ATTEMPTS; attempt += 1) {
    const rows = await db.getAll('PRAGMA wal_checkpoint(TRUNCATE)');
    if (Number(Object.values(rows[0] ?? {})[0]) === 0) return;
    if (attempt < CHECKPOINT_ATTEMPTS) {
      await new Promise<void>((resolve) => setTimeout(resolve, CHECKPOINT_WAIT_MS));
    }
  }
  throw new Error('wal_checkpoint stayed busy');
}

async function keepCopy(opener: DatabaseOpener): Promise<boolean> {
  if (await opener.damagedCopyExists().catch(() => false)) return true;
  return opener.keepCopyOfDamagedFile().catch(() => false);
}

async function openChecked(opener: DatabaseOpener): Promise<Database> {
  const write = await opener.open('write');
  let ok = false;
  try {
    const rows = await write.getAll('PRAGMA quick_check');
    ok = rows.length === 1 && Object.values(rows[0] ?? {})[0] === 'ok';
  } catch (error) {
    // quick_check itself can fail on a corrupt file. Any other error (disk full, locked) is not damage.
    if (!isCorruption(error)) {
      await write.close().catch(() => undefined);
      throw error;
    }
  }
  if (ok) return write;

  // Only a failed check means damage. Keep a copy first. The original is never changed or removed.
  await write.close().catch(() => undefined);
  // An earlier copy is kept as it is, so a later launch never overwrites it.
  const copied = await keepCopy(opener);
  throw copied ? new AppError('E_DB_DAMAGED') : new AppError('E_DB_DAMAGED', { message: DAMAGED_NO_COPY_MESSAGE });
}

/**
 * "Start again" after a damaged database: removes the database file and then the damaged copy.
 * The next openDatabases call creates a new empty database. Only the damaged-database screen
 * calls this, after the user confirmed. Throws E_VALIDATION when the database file cannot be removed and E_DB_DAMAGED when only the copy cannot.
 */
export async function startAgain(opener: DatabaseOpener): Promise<void> {
  try {
    await opener.removeDatabase();
  } catch {
    // The damaged file is still there, so "Try again" opens it, finds the damage again and offers Start again.
    throw new AppError('E_VALIDATION', { message: START_AGAIN_FAILED_MESSAGE });
  }
  try {
    await opener.removeDamagedCopy();
  } catch {
    // The database file is gone but the copy is not. A plain failure would offer "Try again", which opens a
    // new empty database and leaves the copy on disk with no message. E_DB_DAMAGED keeps "Start again" on screen,
    // and removing again is safe.
    throw new AppError('E_DB_DAMAGED', { message: START_AGAIN_FAILED_MESSAGE });
  }
}

/** Opens the write and read connections, sets PRAGMAs, runs quick_check and migrations. */
export async function openDatabases(opener: DatabaseOpener): Promise<Databases> {
  const write = await openChecked(opener);
  try {
    await write.execBatch(
      'PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA trusted_schema = OFF; PRAGMA secure_delete = ON',
    );
    await runMigrations(write);
  } catch (error) {
    await write.close().catch(() => undefined);
    throw error;
  }

  let read: Database | null = null;
  try {
    read = await opener.open('read');
    await read.execBatch(
      'PRAGMA foreign_keys = ON; PRAGMA trusted_schema = OFF; PRAGMA query_only = ON',
    );
  } catch (error) {
    await read?.close().catch(() => undefined);
    await write.close().catch(() => undefined);
    throw error;
  }

  return {
    write,
    read,
    async close() {
      await read.close();
      await write.close();
    },
  };
}
