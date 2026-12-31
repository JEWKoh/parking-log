import { checkpoint } from '@/shared/db';
import { AppError } from '@/shared/errors';
import type { Database } from '@/shared/db/types';

/**
 * Removes every parking, zone and building in one transaction, then truncates the WAL file.
 * With secure_delete on, the freed content is overwritten, so no readable text stays behind.
 * Throws when the checkpoint stays busy, because the old log frames may still hold text.
 */
export async function deleteAllData(write: Database): Promise<void> {
  await write.transaction(async () => {
    await write.run('DELETE FROM parking');
    await write.run('DELETE FROM building_zone');
    await write.run('DELETE FROM building');
  });
  try {
    await checkpoint(write);
  } catch {
    // The rows are gone, but older text may still sit in the log file. Do not report success.
    throw new AppError('E_VALIDATION', {
      message: 'Your data was deleted, but the clean-up is not finished. Close the app and try again.',
    });
  }
}
