/** Strict readers for rows that come back from the database. Values are checked, never cast. */

export type RawRow = Record<string, unknown>;

const BAD_ROW = 'The saved data is not in the expected shape.';

export function readRecord(row: unknown): RawRow {
  if (typeof row !== 'object' || row === null || Array.isArray(row)) throw new Error(BAD_ROW);
  return row as RawRow;
}

export function readString(row: RawRow, key: string, min: number, max: number): string {
  const value = row[key];
  if (typeof value !== 'string' || value.length < min || value.length > max) throw new Error(BAD_ROW);
  return value;
}

export function readNullableString(row: RawRow, key: string, min: number, max: number): string | null {
  const value = row[key];
  if (value === null) return null;
  return readString(row, key, min, max);
}

export function readFlag(row: RawRow, key: string): boolean {
  const value = row[key];
  if (value !== 0 && value !== 1) throw new Error(BAD_ROW);
  return value === 1;
}

export function readPattern(row: RawRow, key: string, pattern: RegExp): string {
  const value = row[key];
  if (typeof value !== 'string' || !pattern.test(value)) throw new Error(BAD_ROW);
  return value;
}
