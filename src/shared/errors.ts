export type ErrorCode =
  | 'E_VALIDATION'
  | 'E_DUPLICATE'
  | 'E_IN_USE'
  | 'E_NOT_FOUND'
  | 'E_DB_DAMAGED'
  | 'E_IMAGE'
  | 'E_PHOTO_LIMIT';

const MESSAGES: Record<ErrorCode, string> = {
  E_VALIDATION: 'Check the details and try again.',
  E_DUPLICATE: 'That name is already saved.',
  E_IN_USE: 'This is used by a saved parking, so it cannot be deleted.',
  E_NOT_FOUND: 'That item could not be found.',
  E_DB_DAMAGED: 'The saved data looks damaged. A copy was kept. Nothing was deleted.',
  E_IMAGE: 'That photo could not be used. Please choose another.',
  E_PHOTO_LIMIT: 'A parking can hold up to 3 photos.',
};

/** Shown when the damaged file could not be copied. */
export const DAMAGED_NO_COPY_MESSAGE =
  'The saved data looks damaged. No copy could be made. Nothing was deleted.';

/** Shown when "Start again" could not remove the damaged files. */
export const START_AGAIN_FAILED_MESSAGE = 'The damaged data could not be removed. Try again.';

/** Shown when "Delete all my data" could not remove the damaged copy. */
export const COPY_NOT_REMOVED_MESSAGE =
  'Your data was deleted, but the copy of the damaged data was not removed. Close the app and try again.';

const UNKNOWN_MESSAGE = 'Something went wrong. Nothing was changed.';

/** One invalid field and its plain message. */
export interface FieldProblem {
  field: string;
  message: string;
}

/** An expected failure. The message is plain text and safe to show to the user. */
export class AppError extends Error {
  readonly code: ErrorCode;
  /** building, zone, level, lot, date or name. Null when no field applies. */
  readonly field: string | null;
  /** Every problem found, first problem first, when a save has more than one. Empty otherwise. */
  readonly problems: readonly FieldProblem[];

  constructor(
    code: ErrorCode,
    options: { field?: string; message?: string; problems?: readonly FieldProblem[] } = {},
  ) {
    super(options.message ?? MESSAGES[code]);
    Object.setPrototypeOf(this, new.target.prototype);
    this.name = 'AppError';
    this.code = code;
    this.field = options.field ?? null;
    this.problems = options.problems ?? [];
  }
}

/** Plain text for any thrown value. Never contains SQL, paths or stacks. */
export function messageForError(error: unknown): string {
  if (error instanceof AppError) return error.message;
  return UNKNOWN_MESSAGE;
}
