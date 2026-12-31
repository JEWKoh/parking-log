function messageOf(error: unknown): string {
  // Not instanceof: a native module can throw an Error from another realm.
  if (typeof error !== 'object' || error === null || !('message' in error)) return '';
  return typeof error.message === 'string' ? error.message : '';
}

/** True when SQLite refused a row because a UNIQUE rule would be broken. */
export function isUniqueViolation(error: unknown): boolean {
  return /UNIQUE constraint failed/i.test(messageOf(error));
}

/** True when SQLite refused a row because of a FOREIGN KEY rule. */
export function isForeignKeyViolation(error: unknown): boolean {
  return /FOREIGN KEY constraint failed/i.test(messageOf(error));
}
