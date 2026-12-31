export type SqlValue = string | number | null;
export type SqlParams = readonly SqlValue[];
export type SqlRow = Record<string, SqlValue>;

export interface RunResult {
  changes: number;
}

/** The small database surface used by repositories. expo-sqlite and node:sqlite both implement it. */
export interface Database {
  run(sql: string, params?: SqlParams): Promise<RunResult>;
  getAll(sql: string, params?: SqlParams): Promise<SqlRow[]>;
  getFirst(sql: string, params?: SqlParams): Promise<SqlRow | null>;
  /** Several statements without parameters. Used by migrations only. */
  execBatch(sql: string): Promise<void>;
  /** Runs work in one transaction. Commits when it resolves, rolls back when it rejects. */
  transaction<T>(work: () => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

export type ConnectionRole = 'write' | 'read';

export interface DatabaseOpener {
  open(role: ConnectionRole): Promise<Database>;
  /** Keeps a copy of a damaged database file beside the original. Never removes the original. Resolves true when the copy exists. */
  keepCopyOfDamagedFile(): Promise<boolean>;
  /** True when a damaged copy from an earlier launch exists. Such a copy is never replaced. */
  damagedCopyExists(): Promise<boolean>;
  /** Removes the database file and its -wal and -shm files. Only "Start again" calls this. Rejects when a file cannot be removed. */
  removeDatabase(): Promise<void>;
  /** Removes the damaged copy and its -wal and -shm files, each only if it exists. Rejects when a file cannot be removed. */
  removeDamagedCopy(): Promise<void>;
}

export interface Databases {
  write: Database;
  read: Database;
  close(): Promise<void>;
}

export interface Migration {
  version: number;
  sql: string;
}
