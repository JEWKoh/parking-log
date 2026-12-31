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

/** Capitals, with every run of white space reduced to one space, so "3a" and "3A" are one level. */
export function normaliseLevel(text: string): string {
  return text.trim().replace(/\s+/g, ' ').toUpperCase();
}

export function validateLevel(text: string): string {
  const level = normaliseLevel(text);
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

const NUMBERED_LEVEL = /^([1-9]|1\d|2[01])[AB]?$/;

/** How a list row writes a level: "Level 3A" for levels 1 to 21, otherwise as formatLevel. */
export function describeLevel(level: string): string {
  return NUMBERED_LEVEL.test(level) ? `Level ${level}` : formatLevel(level);
}

export type LevelChoice =
  | { kind: 'option'; value: string; suffix: '' | 'A' | 'B' }
  | { kind: 'other'; text: string };

const FIXED_VALUES = new Set<string>([OPEN_AIR, ...BASEMENT_LEVELS]);
const FLOOR_WITH_SUFFIX = /^([1-9]|1\d|2[01])([AB])?$/;

/** Turns a stored level such as "3A" or "OPEN_AIR" back into what the form shows. */
export function parseLevelValue(level: string): LevelChoice {
  if (FIXED_VALUES.has(level)) return { kind: 'option', value: level, suffix: '' };
  const floor = FLOOR_WITH_SUFFIX.exec(level);
  if (floor) {
    return { kind: 'option', value: floor[1] ?? level, suffix: floor[2] === 'A' || floor[2] === 'B' ? floor[2] : '' };
  }
  return { kind: 'other', text: level };
}

/** The one value that is saved for a choice: "3" plus "A" is "3A". */
export function levelValueOf(choice: LevelChoice | null): string {
  if (choice === null) return '';
  return choice.kind === 'other' ? choice.text : `${choice.value}${choice.suffix}`;
}

/** True for the levels 1 to 21, which offer the A and B choice. */
export function allowsSuffix(choice: LevelChoice | null): boolean {
  return choice?.kind === 'option' && /^([1-9]|1\d|2[01])$/.test(choice.value);
}
