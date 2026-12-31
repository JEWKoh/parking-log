import type { Databases } from '@/shared/db/types';
import { readString } from '@/shared/row';

import { parsePhotoRow } from './rows';
import type { PhotoRepository, PhotoSummary } from './types';

type Connections = Pick<Databases, 'write' | 'read'>;

export function createSqlitePhotoRepository({ write, read }: Connections): PhotoRepository {
  return {
    async listForParking(parkingId) {
      const rows = await read.getAll(
        `SELECT parking_id, position, file_name, added_on
           FROM parking_photo WHERE parking_id = ? ORDER BY position`,
        [parkingId],
      );
      return rows.map(parsePhotoRow);
    },

    async summaryByParking() {
      const rows = await read.getAll(
        'SELECT parking_id, position, file_name, added_on FROM parking_photo ORDER BY parking_id, position',
      );
      const summaries = new Map<string, PhotoSummary>();
      for (const photo of rows.map(parsePhotoRow)) {
        const found = summaries.get(photo.parkingId);
        if (found) found.count += 1;
        else summaries.set(photo.parkingId, { parkingId: photo.parkingId, count: 1, firstFileName: photo.fileName });
      }
      return [...summaries.values()];
    },

    async listExpired(cutoff) {
      const rows = await read.getAll(
        `SELECT parking_id, position, file_name, added_on
           FROM parking_photo
          WHERE added_on < ?
            AND parking_id <> COALESCE(
                  (SELECT id FROM parking ORDER BY parked_on DESC, created_at DESC LIMIT 1), '')
          ORDER BY added_on, parking_id, position`,
        [cutoff],
      );
      return rows.map(parsePhotoRow);
    },

    async deleteRows(fileNames) {
      await write.transaction(async () => {
        const touched = new Set<string>();
        for (const fileName of fileNames) {
          const row = await write.getFirst('SELECT parking_id FROM parking_photo WHERE file_name = ?', [fileName]);
          if (!row) continue;
          touched.add(readString(row, 'parking_id', 1, 100));
          await write.run('DELETE FROM parking_photo WHERE file_name = ?', [fileName]);
        }
        for (const parkingId of touched) await renumber(write, parkingId);
      });
    },

    async fileNames() {
      const rows = await read.getAll('SELECT file_name FROM parking_photo');
      return rows.map((row) => readString(row, 'file_name', 1, 100));
    },
  };
}

/** Rewrites the rows of one parking as positions 1, 2, 3 in their current order. Runs inside a transaction. */
async function renumber(write: Connections['write'], parkingId: string): Promise<void> {
  const rows = (
    await write.getAll(
      'SELECT parking_id, position, file_name, added_on FROM parking_photo WHERE parking_id = ? ORDER BY position',
      [parkingId],
    )
  ).map(parsePhotoRow);
  await write.run('DELETE FROM parking_photo WHERE parking_id = ?', [parkingId]);
  for (const [index, row] of rows.entries()) {
    await write.run(
      'INSERT INTO parking_photo (parking_id, position, file_name, added_on) VALUES (?, ?, ?, ?)',
      [parkingId, index + 1, row.fileName, row.addedOn],
    );
  }
}
