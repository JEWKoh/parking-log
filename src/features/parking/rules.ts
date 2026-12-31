import { LEVEL_MAX, LOT_MAX, OPEN_AIR, RECENT_LEVELS, RECORD_DAYS } from '@/shared/constants';
import { addDays, isCalendarDate } from '@/shared/date';
import { AppError } from '@/shared/errors';

import type { LevelOption } from './types';

const BASEMENT_LEVELS = ['B1', 'B2', 'B2M', 'B3', 'B4', 'B5'] as const;
const FLOOR_COUNT = 21;

/** "OPEN_AIR" becomes "Open air". Other values are returned unchanged. */
export function formatLevel(level: string): string {
  return level === OPEN_AIR ? 'Open air' : level;
}

/** recent are stored level values, most recent first. Returns the full dropdown order. */
export function buildLevelOptions(recent: readonly string[]): LevelOption[] {
  const seen = new Set<string>();
  const recentOptions: LevelOption[] = [];
  for (const value of recent) {
    if (seen.has(value)) continue;
    seen.add(value);
    recentOptions.push({ value, label: formatLevel(value), group: 'recent' });
    if (recentOptions.length === RECENT_LEVELS) break;
  }
  return [
    ...recentOptions,
    { value: OPEN_AIR, label: 'Open air', group: 'open-air' },
    ...BASEMENT_LEVELS.map((value): LevelOption => ({ value, label: value, group: 'basement' })),
    ...Array.from({ length: FLOOR_COUNT }, (_, index): LevelOption => {
      const value = String(index + 1);
      return { value, label: value, group: 'floor' };
    }),
    { value: '', label: 'Other', group: 'other' },
  ];
}

function invalid(field: string, message: string): AppError {
  return new AppError('E_VALIDATION', { field, message });
}

export function validateLevel(text: string): string {
  const level = text.trim();
  if (level === '') throw invalid('level', 'Choose a level');
  if (level.length > LEVEL_MAX) throw invalid('level', `Use ${LEVEL_MAX} characters or fewer`);
  return level;
}

export function validateLot(text: string): string {
  const lot = text.trim();
  if (lot === '') throw invalid('lot', 'Enter the lot number');
  if (lot.length > LOT_MAX) throw invalid('lot', `Use ${LOT_MAX} characters or fewer`);
  return lot;
}

/**
 * A date must be real, not after today and at most 60 days back. An edit that keeps the
 * stored date is accepted whatever its age.
 */
export function validateDate(date: string, today: string, storedDate: string | null): string {
  if (!isCalendarDate(date)) throw invalid('date', 'Choose a date');
  if (date === storedDate) return date;
  if (date > today) throw invalid('date', 'The date cannot be in the future');
  if (date < addDays(today, -RECORD_DAYS)) {
    throw invalid('date', `Choose a date within the last ${RECORD_DAYS} days`);
  }
  return date;
}
