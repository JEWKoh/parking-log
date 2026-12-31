import { AppError } from '@/shared/errors';

import { runMigrations } from './migrations';
import type { Database, DatabaseOpener, Databases } from './types';

export * from './types';
export { MIGRATIONS, runMigrations } from './migrations';

/** PRAGMA wal_checkpoint(TRUNCATE) on a write connection. */
export async function checkpoint(db: Database): Promise<void> {
  await db.getAll('PRAGMA wal_checkpoint(TRUNCATE)');
}

async function openChecked(opener: DatabaseOpener): Promise<Database> {
  let write: Database | null = null;
  try {
    write = await opener.open('write');
    const rows = await write.getAll('PRAGMA quick_check');
    const ok = rows.length === 1 && Object.values(rows[0] ?? {})[0] === 'ok';
    if (!ok) throw new Error('quick_check failed');
    return write;
  } catch {
    // Keep a copy first. The original file is never changed or removed here.
    if (write) await write.close().catch(() => undefined);
    await opener.keepCopyOfDamagedFile();
    throw new AppError('E_DB_DAMAGED');
  }
}

/** Opens the write and read connections, sets PRAGMAs, runs quick_check and migrations. */
export async function openDatabases(opener: DatabaseOpener): Promise<Databases> {
  const write = await openChecked(opener);
  await write.execBatch(
    'PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA trusted_schema = OFF; PRAGMA secure_delete = ON',
  );
  try {
    await runMigrations(write);
  } catch (error) {
    await write.close().catch(() => undefined);
    throw error;
  }

  const read = await opener.open('read');
  await read.execBatch(
    'PRAGMA foreign_keys = ON; PRAGMA trusted_schema = OFF; PRAGMA query_only = ON',
  );

  return {
    write,
    read,
    async close() {
      await read.close();
      await write.close();
    },
  };
}
