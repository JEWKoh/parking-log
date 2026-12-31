import { FORGET_BELOW, LEVEL_MAX, MAX_SCORE } from '@/shared/constants';
import { readFlag, readNullableString, readPattern, readRecord, readString, type RawRow } from '@/shared/row';

import type { MemoryRecord, VisitRecord } from './types';

const TEXT_MAX = 100;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function readScore(record: RawRow): number {
  const value = record.score;
  if (typeof value !== 'number' || !Number.isFinite(value) || value < FORGET_BELOW || value > MAX_SCORE) {
    throw new Error('The saved data is not in the expected shape.');
  }
  return value;
}

/** A stored memory row joined with the building and zone names. Throws on a bad value. */
export function parseMemoryRow(row: unknown): MemoryRecord {
  const record = readRecord(row);
  return {
    buildingId: readString(record, 'building_id', 1, TEXT_MAX),
    buildingName: readString(record, 'building_name', 1, TEXT_MAX),
    isHome: readFlag(record, 'is_home'),
    zoneId: readNullableString(record, 'zone_id', 1, TEXT_MAX),
    zoneName: readNullableString(record, 'zone_name', 1, TEXT_MAX),
    level: readString(record, 'level', 1, LEVEL_MAX),
    score: readScore(record),
    lastOn: readPattern(record, 'last_on', DATE_PATTERN),
  };
}

/** A parking row joined with the building and zone names. It has no lot number. Throws on a bad value. */
export function parseVisitRow(row: unknown): VisitRecord {
  const record = readRecord(row);
  return {
    id: readString(record, 'id', 1, TEXT_MAX),
    buildingId: readString(record, 'building_id', 1, TEXT_MAX),
    buildingName: readString(record, 'building_name', 1, TEXT_MAX),
    isHome: readFlag(record, 'is_home'),
    zoneId: readNullableString(record, 'zone_id', 1, TEXT_MAX),
    zoneName: readNullableString(record, 'zone_name', 1, TEXT_MAX),
    level: readString(record, 'level', 1, LEVEL_MAX),
    parkedOn: readPattern(record, 'parked_on', DATE_PATTERN),
    createdAt: readString(record, 'created_at', 1, TEXT_MAX),
  };
}
