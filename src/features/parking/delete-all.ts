import type { PhotoStore } from '@/features/photos';
import { checkpoint } from '@/shared/db';
import { AppError, COPY_NOT_REMOVED_MESSAGE } from '@/shared/errors';
import type { Database, DatabaseOpener } from '@/shared/db/types';

/**
 * Removes every memory score, parking, zone and building in one transaction, then truncates the WAL file.
 * With secure_delete on, the freed content is overwritten, so no readable text stays behind.
 * Then removes every photo file and the damaged-database copy and its -wal and -shm files, if they exist.
 * Throws when the checkpoint stays busy (old log frames may still hold text) or when a copy file
 * cannot be removed, so success is never reported while readable data is left.
 */
export async function deleteAllData(
  write: Database,
  files: Pick<DatabaseOpener, 'removeDamagedCopy'>,
  photos: Pick<PhotoStore, 'removeAll'>,
): Promise<void> {
  await write.transaction(async () => {
    await write.run('DELETE FROM building_memory');
    await write.run('DELETE FROM parking');
    await write.run('DELETE FROM building_zone');
    await write.run('DELETE FROM building');
  });
  let message: string | null = null;
  try {
    await checkpoint(write);
  } catch {
    // The rows are gone, but older text may still sit in the log file. Do not report success.
    message = 'Your data was deleted, but the clean-up is not finished. Close the app and try again.';
  }
  try {
    await photos.removeAll();
  } catch {
    message ??= 'Your data was deleted, but some photos were not removed. Close the app and try again.';
  }
  try {
    await files.removeDamagedCopy();
  } catch {
    message ??= COPY_NOT_REMOVED_MESSAGE;
  }
  if (message !== null) throw new AppError('E_VALIDATION', { message });
}
