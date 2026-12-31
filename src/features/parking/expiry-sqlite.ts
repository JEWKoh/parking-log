import type { Databases } from '@/shared/db/types';
import { checkpoint } from '@/shared/db';
import { FORGET_BELOW, LEVEL_MAX, MAX_SCORE } from '@/shared/constants';
import { readNullableString, readPattern, readRecord, readString } from '@/shared/row';

import type { ExpiredRecords, ExpiryRepository, ScoreRow } from './types';

const TEXT_MAX = 100;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const EXPIRED_SQL = `SELECT id, building_id, zone_id, level, parked_on
   FROM parking
  WHERE parked_on < ?
    AND id <> (SELECT id FROM parking ORDER BY parked_on DESC, created_at DESC LIMIT 1)
  ORDER BY parked_on, created_at`;

function readScore(row: unknown): ScoreRow {
  const record = readRecord(row);
  const score = record.score;
  if (typeof score !== 'number' || !(score >= FORGET_BELOW && score <= MAX_SCORE)) {
    throw new Error('The saved data is not in the expected shape.');
  }
  return {
    zoneId: readNullableString(record, 'zone_id', 1, TEXT_MAX),
    level: readString(record, 'level', 1, LEVEL_MAX),
    score,
    lastOn: readPattern(record, 'last_on', DATE_PATTERN),
  };
}

/** The id of a memory row is made from its building, zone and level, so one level is stored once. */
function memoryId(buildingId: string, row: ScoreRow): string {
  return JSON.stringify([buildingId, row.zoneId ?? '', row.level]);
}

export function createSqliteExpiryRepository({ write }: Pick<Databases, 'write'>): ExpiryRepository {
  return {
    async expire(cutoff, apply) {
      const result = await write.transaction(async (): Promise<ExpiredRecords> => {
        const rows = await write.getAll(EXPIRED_SQL, [cutoff]);
        const fileNames: string[] = [];
        for (const raw of rows) {
          const record = readRecord(raw);
          const id = readString(record, 'id', 1, TEXT_MAX);
          const buildingId = readString(record, 'building_id', 1, TEXT_MAX);
          const visit = {
            zoneId: readNullableString(record, 'zone_id', 1, TEXT_MAX),
            level: readString(record, 'level', 1, LEVEL_MAX),
            parkedOn: readPattern(record, 'parked_on', DATE_PATTERN),
          };
          const stored = await write.getAll(
            'SELECT zone_id, level, score, last_on FROM building_memory WHERE building_id = ? ORDER BY last_on DESC, level',
            [buildingId],
          );
          const scores = apply(stored.map(readScore), visit);
          await write.run('DELETE FROM building_memory WHERE building_id = ?', [buildingId]);
          for (const score of scores) {
            await write.run(
              'INSERT INTO building_memory (id, building_id, zone_id, level, score, last_on) VALUES (?, ?, ?, ?, ?, ?)',
              [memoryId(buildingId, score), buildingId, score.zoneId, score.level, score.score, score.lastOn],
            );
          }
          const photos = await write.getAll('SELECT file_name FROM parking_photo WHERE parking_id = ? ORDER BY position', [id]);
          for (const photo of photos) fileNames.push(readString(photo, 'file_name', 1, TEXT_MAX));
          await write.run('DELETE FROM parking WHERE id = ?', [id]);
        }
        return { count: rows.length, fileNames };
      });
      // With secure_delete on, truncating the log leaves no readable text of the removed records.
      if (result.count > 0) await checkpoint(write);
      return result;
    },

    async forgetMemoryBefore(cutoff) {
      const { changes } = await write.run(
        `DELETE FROM building_memory
          WHERE building_id IN (SELECT building_id FROM building_memory GROUP BY building_id HAVING MAX(last_on) < ?)
            AND building_id NOT IN (SELECT building_id FROM parking WHERE parked_on >= ?)`,
        [cutoff, cutoff],
      );
      if (changes > 0) await checkpoint(write);
      return changes;
    },
  };
}
