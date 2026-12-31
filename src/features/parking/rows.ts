import { LEVEL_MAX, LOT_MAX } from '@/shared/constants';
import { readNullableString, readPattern, readRecord, readString } from '@/shared/row';

import type { Parking, ParkingListItem } from './types';

const TEXT_MAX = 100;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Throws when a value has the wrong type or length. */
export function parseParkingRow(row: unknown): Parking {
  const record = readRecord(row);
  return {
    id: readString(record, 'id', 1, TEXT_MAX),
    buildingId: readString(record, 'building_id', 1, TEXT_MAX),
    zoneId: readNullableString(record, 'zone_id', 1, TEXT_MAX),
    level: readString(record, 'level', 1, LEVEL_MAX),
    lotNumber: readString(record, 'lot_number', 1, LOT_MAX),
    parkedOn: readPattern(record, 'parked_on', DATE_PATTERN),
    createdAt: readString(record, 'created_at', 1, TEXT_MAX),
  };
}

/** A parking row joined with the building name and the zone name. */
export function parseListRow(row: unknown): ParkingListItem {
  const record = readRecord(row);
  return {
    ...parseParkingRow(row),
    buildingName: readString(record, 'building_name', 1, TEXT_MAX),
    zoneName: readNullableString(record, 'zone_name', 1, TEXT_MAX),
  };
}
