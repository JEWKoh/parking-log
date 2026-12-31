import { BUILDING_NAME_MAX, ZONE_NAME_MAX } from '@/shared/constants';
import { AppError } from '@/shared/errors';

import type { Building } from './types';

/** SQLite NOCASE folds ASCII letters only. Name checks in code and in the fakes do the same. */
export function foldName(name: string): string {
  return name.replace(/[A-Z]/g, (letter) => letter.toLowerCase());
}

/** Trims the text and reduces repeated spaces to one. */
export function normaliseName(text: string): string {
  return text.trim().replace(/\s+/g, ' ');
}

function validateName(text: string, max: number): string {
  const name = normaliseName(text);
  if (name === '') throw new AppError('E_VALIDATION', { field: 'name', message: 'Enter a name' });
  if (name.length > max) {
    throw new AppError('E_VALIDATION', { field: 'name', message: `Use ${max} characters or fewer` });
  }
  return name;
}

export function validateBuildingName(text: string): string {
  return validateName(text, BUILDING_NAME_MAX);
}

export function validateZoneName(text: string): string {
  return validateName(text, ZONE_NAME_MAX);
}

/** Home first, then most recently used, then never-used newest first. */
export function sortBuildings(buildings: readonly Building[]): Building[] {
  return [...buildings].sort((a, b) => {
    if (a.isHome !== b.isHome) return a.isHome ? -1 : 1;
    if (a.lastUsedAt !== b.lastUsedAt) {
      if (a.lastUsedAt === null) return 1;
      if (b.lastUsedAt === null) return -1;
      return a.lastUsedAt < b.lastUsedAt ? 1 : -1;
    }
    if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? 1 : -1;
    return a.name.localeCompare(b.name);
  });
}

/** Case-insensitive match of the typed text against building names. */
export function matchesFilter(name: string, filter: string): boolean {
  return name.toLowerCase().includes(filter.toLowerCase());
}
