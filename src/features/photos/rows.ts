import { readPattern, readRecord, readString } from '@/shared/row';

import { isPhotoFileName } from './rules';
import type { ParkingPhoto } from './types';

const BAD_ROW = 'The saved data is not in the expected shape.';
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Throws when a value has the wrong type, an unknown position or a name the app did not generate. */
export function parsePhotoRow(row: unknown): ParkingPhoto {
  const record = readRecord(row);
  const position = record.position;
  if (typeof position !== 'number' || !Number.isInteger(position) || position < 1 || position > 3) {
    throw new Error(BAD_ROW);
  }
  const fileName = readString(record, 'file_name', 5, 68);
  if (!isPhotoFileName(fileName)) throw new Error(BAD_ROW);
  return {
    parkingId: readString(record, 'parking_id', 1, 100),
    position,
    fileName,
    addedOn: readPattern(record, 'added_on', DATE_PATTERN),
  };
}
