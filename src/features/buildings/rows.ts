import { BUILDING_NAME_MAX, ZONE_NAME_MAX } from '@/shared/constants';
import { readFlag, readRecord, readString } from '@/shared/row';

import type { Building, Zone } from './types';

const TEXT_MAX = 100;

/** Throws when a value has the wrong type or length. */
export function parseZoneRow(row: unknown): Zone {
  const record = readRecord(row);
  return {
    id: readString(record, 'id', 1, TEXT_MAX),
    buildingId: readString(record, 'building_id', 1, TEXT_MAX),
    name: readString(record, 'name', 1, ZONE_NAME_MAX),
    createdAt: readString(record, 'created_at', 1, TEXT_MAX),
  };
}

export function parseBuildingRow(row: unknown): Omit<Building, 'zones' | 'lastUsedAt'> {
  const record = readRecord(row);
  return {
    id: readString(record, 'id', 1, TEXT_MAX),
    name: readString(record, 'name', 1, BUILDING_NAME_MAX),
    isHome: readFlag(record, 'is_home'),
    createdAt: readString(record, 'created_at', 1, TEXT_MAX),
  };
}
