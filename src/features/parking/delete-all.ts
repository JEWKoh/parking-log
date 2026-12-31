import { checkpoint } from '@/shared/db';
import type { Database } from '@/shared/db/types';

/**
 * Removes every parking, zone and building in one transaction, then truncates the WAL file.
 * With secure_delete on, the freed content is overwritten, so no readable text stays behind.
 */
export async function deleteAllData(write: Database): Promise<void> {
  await write.transaction(async () => {
    await write.run('DELETE FROM parking');
    await write.run('DELETE FROM building_zone');
    await write.run('DELETE FROM building');
  });
  await checkpoint(write);
}
