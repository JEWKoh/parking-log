import { MEMORY_DAYS, RECORD_DAYS } from '@/shared/constants';
import { addDays, toLocalDate } from '@/shared/date';

import type { ExpiryDependencies, ExpiryService } from './types';

/**
 * Removes records older than RECORD_DAYS (keeping the most recent parking) after adding them to the
 * stored memory, forgets memory older than MEMORY_DAYS, then deletes the photo files of the removed
 * records. The database changes first; a failed expire rejects before any file is touched.
 */
export function createExpiryService({ repository, photoStore, clock, apply }: ExpiryDependencies): ExpiryService {
  return {
    async cleanUp() {
      const today = toLocalDate(clock.now());
      const expired = await repository.expire(addDays(today, -RECORD_DAYS), apply);
      let forgotten = 0;
      let failure: unknown = null;
      try {
        forgotten = await repository.forgetMemoryBefore(addDays(today, -MEMORY_DAYS));
      } catch (error) {
        failure = error;
      }
      // The records are gone, so their files go too, each on its own. A missing file is not an error.
      for (const fileName of expired.fileNames) {
        await photoStore.remove(fileName).catch(() => undefined);
      }
      if (failure !== null) throw failure;
      return { expired: expired.count, forgotten };
    },
  };
}
