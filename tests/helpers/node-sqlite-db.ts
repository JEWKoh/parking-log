import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { openDatabases } from '@/shared/db';
import type {
  ConnectionRole,
  Database,
  DatabaseOpener,
  Databases,
  SqlParams,
  SqlRow,
  SqlValue,
} from '@/shared/db/types';

function toParams(params: SqlParams | undefined): SqlValue[] {
  return params ? [...params] : [];
}

function toRow(row: Record<string, unknown>): SqlRow {
  return { ...row } as SqlRow;
}

/**
 * The app's small Database interface on node:sqlite.
 * Foreign keys are left off here on purpose: the app must turn them on itself.
 */
export function createNodeSqliteDatabase(path: string): Database {
  const db = new DatabaseSync(path, { enableForeignKeyConstraints: false });
  return {
    // async, so an SQL error is a rejected promise like it is with expo-sqlite, not a sync throw
    async run(sql, params) {
      const result = db.prepare(sql).run(...toParams(params));
      return { changes: Number(result.changes) };
    },
    async getAll(sql, params) {
      return db.prepare(sql).all(...toParams(params)).map(toRow);
    },
    async getFirst(sql, params) {
      const row = db.prepare(sql).get(...toParams(params));
      return row ? toRow(row) : null;
    },
    async execBatch(sql) {
      db.exec(sql);
    },
    async transaction(work) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const result = await work();
        db.exec('COMMIT');
        return result;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    close() {
      if (db.isOpen) db.close();
      return Promise.resolve();
    },
  };
}

export interface NodeSqliteOpener extends DatabaseOpener {
  readonly path: string;
  readonly copyPath: string;
  copies: number;
}

export function createNodeSqliteOpener(path: string): NodeSqliteOpener {
  const opener: NodeSqliteOpener = {
    path,
    copyPath: `${path}.damaged-copy`,
    copies: 0,
    open(_role: ConnectionRole) {
      return Promise.resolve(createNodeSqliteDatabase(path));
    },
    keepCopyOfDamagedFile() {
      copyFileSync(path, opener.copyPath);
      opener.copies += 1;
      return Promise.resolve(true);
    },
    damagedCopyExists() {
      return Promise.resolve(existsSync(opener.copyPath));
    },
    removeDatabase() {
      for (const file of [path, `${path}-wal`, `${path}-shm`]) rmSync(file, { force: true });
      return Promise.resolve();
    },
    removeDamagedCopy() {
      for (const file of [opener.copyPath, `${opener.copyPath}-wal`, `${opener.copyPath}-shm`]) {
        rmSync(file, { force: true });
      }
      return Promise.resolve();
    },
  };
  return opener;
}

export interface TestDatabases extends Databases {
  readonly dir: string;
  readonly path: string;
  /** Closes both connections and removes the temporary folder. */
  cleanup(): Promise<void>;
}

/** Opens one write and one query_only connection through the app's own openDatabases. */
export async function openTestDatabases(): Promise<TestDatabases> {
  const dir = mkdtempSync(join(tmpdir(), 'parking-log-test-'));
  const path = join(dir, 'parking-log.db');
  const databases = await openDatabases(createNodeSqliteOpener(path));
  return {
    ...databases,
    dir,
    path,
    async cleanup() {
      await databases.close();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

export function makeTempDatabasePath(): { dir: string; path: string; remove(): void } {
  const dir = mkdtempSync(join(tmpdir(), 'parking-log-test-'));
  return {
    dir,
    path: join(dir, 'parking-log.db'),
    remove: () => rmSync(dir, { recursive: true, force: true }),
  };
}

/** True when the text is found in the database file or its -wal file. */
export function fileTextContains(databasePath: string, text: string): boolean {
  const needle = Buffer.from(text, 'utf8');
  return [databasePath, `${databasePath}-wal`].some(
    (file) => existsSync(file) && readFileSync(file).includes(needle),
  );
}

/** Counts every statement sent to a database. Used to prove that nothing ran. */
export function withStatementLog(db: Database): { db: Database; statements: string[] } {
  const statements: string[] = [];
  const logged: Database = {
    run: (sql, params) => (statements.push(sql), db.run(sql, params)),
    getAll: (sql, params) => (statements.push(sql), db.getAll(sql, params)),
    getFirst: (sql, params) => (statements.push(sql), db.getFirst(sql, params)),
    execBatch: (sql) => (statements.push(sql), db.execBatch(sql)),
    transaction: (work) => db.transaction(work),
    close: () => db.close(),
  };
  return { db: logged, statements };
}

/**
 * Lets the first allowed statements through and rejects every later one, whether it arrives
 * through run or inside an execBatch script. For rollback tests.
 */
export function failingAfter(db: Database, allowedStatements: number): Database {
  let statements = 0;
  const refuse = (): boolean => {
    statements += 1;
    return statements > allowedStatements;
  };
  return {
    ...db,
    run(sql, params) {
      if (refuse()) return Promise.reject(new Error('injected failure'));
      return db.run(sql, params);
    },
    async execBatch(sql) {
      for (const statement of sql.split(';').filter((part) => part.trim() !== '')) {
        if (refuse()) throw new Error('injected failure');
        await db.execBatch(statement);
      }
    },
    transaction: (work) => db.transaction(work),
  };
}
