import type { Database, Migration } from '@/shared/db/types';

/** Migration 1 is SPEC.md section 5.1. Change it only together with the spec. */
const MIGRATION_1 = `
CREATE TABLE building (
  id         TEXT PRIMARY KEY NOT NULL,
  name       TEXT NOT NULL COLLATE NOCASE UNIQUE
             CHECK (name = trim(name) AND length(name) BETWEEN 1 AND 80),
  is_home    INTEGER NOT NULL DEFAULT 0 CHECK (is_home IN (0, 1)),
  created_at TEXT NOT NULL
) STRICT;
CREATE UNIQUE INDEX building_one_home_idx ON building (is_home) WHERE is_home = 1;

CREATE TABLE building_zone (
  id          TEXT PRIMARY KEY NOT NULL,
  building_id TEXT NOT NULL REFERENCES building(id) ON DELETE CASCADE,
  name        TEXT NOT NULL COLLATE NOCASE
              CHECK (name = trim(name) AND length(name) BETWEEN 1 AND 30),
  created_at  TEXT NOT NULL,
  UNIQUE (building_id, name),
  UNIQUE (building_id, id)
) STRICT;

CREATE TABLE parking (
  id          TEXT PRIMARY KEY NOT NULL,
  building_id TEXT NOT NULL REFERENCES building(id) ON DELETE RESTRICT,
  zone_id     TEXT,
  level       TEXT NOT NULL CHECK (level = trim(level) AND length(level) BETWEEN 1 AND 20),
  lot_number  TEXT NOT NULL CHECK (lot_number = trim(lot_number) AND length(lot_number) BETWEEN 1 AND 20),
  parked_on   TEXT NOT NULL CHECK (parked_on GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  created_at  TEXT NOT NULL,
  FOREIGN KEY (building_id, zone_id) REFERENCES building_zone (building_id, id) ON DELETE RESTRICT
) STRICT;
CREATE INDEX parking_date_idx     ON parking (parked_on DESC, created_at DESC);
CREATE INDEX parking_building_idx ON parking (building_id);
`;

/** Migration 2 is SPEC.md section 5.2 (Part 2). */
const MIGRATION_2 = `
CREATE TABLE parking_photo (
  parking_id TEXT NOT NULL REFERENCES parking(id) ON DELETE CASCADE,
  position   INTEGER NOT NULL CHECK (position BETWEEN 1 AND 3),
  file_name  TEXT NOT NULL UNIQUE,
  added_on   TEXT NOT NULL CHECK (added_on GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  PRIMARY KEY (parking_id, position)
) STRICT;
CREATE INDEX parking_photo_added_idx ON parking_photo (added_on);
`;

/** Migration 3 is SPEC.md section 5.3 (Part 3). */
const MIGRATION_3 = `
CREATE TABLE building_memory (
  id          TEXT PRIMARY KEY NOT NULL,
  building_id TEXT NOT NULL REFERENCES building(id) ON DELETE CASCADE,
  zone_id     TEXT,
  level       TEXT NOT NULL CHECK (length(level) BETWEEN 1 AND 20),
  score       REAL NOT NULL CHECK (score >= 0.5 AND score <= 5),
  last_on     TEXT NOT NULL CHECK (last_on GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  FOREIGN KEY (building_id, zone_id) REFERENCES building_zone (building_id, id) ON DELETE CASCADE
) STRICT;
CREATE UNIQUE INDEX building_memory_level_idx ON building_memory (building_id, ifnull(zone_id, ''), level);
`;

export const MIGRATIONS: readonly Migration[] = [
  { version: 1, sql: MIGRATION_1 },
  { version: 2, sql: MIGRATION_2 },
  { version: 3, sql: MIGRATION_3 },
];

const MIGRATION_FAILED = 'The saved data could not be updated. Nothing was changed.';

async function currentVersion(db: Database): Promise<number> {
  const row = await db.getFirst('PRAGMA user_version');
  const value = row ? Object.values(row)[0] : 0;
  return typeof value === 'number' ? value : 0;
}

/**
 * Runs the migrations above the stored user_version. Each one runs in one transaction together
 * with its user_version change, so a failure leaves the old tables, rows and version.
 */
export async function runMigrations(
  db: Database,
  migrations: readonly Migration[] = MIGRATIONS,
): Promise<void> {
  const current = await currentVersion(db);
  const pending = migrations
    .filter((migration) => migration.version > current)
    .sort((a, b) => a.version - b.version);
  for (const migration of pending) {
    if (!Number.isInteger(migration.version)) throw new Error(MIGRATION_FAILED);
    try {
      await db.transaction(async () => {
        await db.execBatch(migration.sql);
        await db.execBatch(`PRAGMA user_version = ${migration.version}`);
      });
    } catch {
      // The cause can hold SQL text, so it is not passed on.
      throw new Error(MIGRATION_FAILED);
    }
  }
}
