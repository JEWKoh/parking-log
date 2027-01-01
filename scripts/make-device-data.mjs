#!/usr/bin/env node
// Writes the two databases that scripts/device-journeys.sh puts on the test emulator. Made-up data only.
// Usage: node scripts/make-device-data.mjs <folder> <today as YYYY-MM-DD>
//   old.db      the tables of the first version: old parkings at one building (T-DEV-006)
//   many.db     600 parkings, 10 a day, and 300 photo rows (T-DEV-007)
//   photos.txt  the file names of the 300 photos
// The tables come from the app's own migrations. Node 22.18 or newer reads that TypeScript file as it is.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { MIGRATIONS } from '../src/shared/db/migrations.ts';

const [folder, today] = process.argv.slice(2);
if (!folder || !/^\d{4}-\d{2}-\d{2}$/.test(today ?? '')) {
  console.error('Usage: node scripts/make-device-data.mjs <folder> <today as YYYY-MM-DD>');
  process.exit(1);
}

const BUILDINGS = 20;
const DAYS = 60;
const PER_DAY = 10;
const PHOTOS = 300;

/** The day a number of days before today. */
function ago(days) {
  const [year, month, day] = today.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day - days)).toISOString().slice(0, 10);
}

/** A new database at the given version of the app's tables. */
function create(name, version) {
  const path = join(folder, name);
  rmSync(path, { force: true });
  const db = new DatabaseSync(path);
  for (const migration of MIGRATIONS.filter((item) => item.version <= version)) db.exec(migration.sql);
  db.exec(`PRAGMA user_version = ${version}`);
  return db;
}

mkdirSync(folder, { recursive: true });

const old = create('old.db', 1);
old.prepare('INSERT INTO building (id, name, is_home, created_at) VALUES (?, ?, 0, ?)').run('old-building', 'Old Mall', `${ago(90)}T08:00:00.000Z`);
const addOld = old.prepare('INSERT INTO parking (id, building_id, level, lot_number, parked_on, created_at) VALUES (?, ?, ?, ?, ?, ?)');
for (let n = 1; n <= 5; n += 1) {
  const day = ago(70 + n);
  addOld.run(`old-${n}`, 'old-building', 'B2', `OLD-${n}`, day, `${day}T08:00:00.000Z`);
}
addOld.run('new-1', 'old-building', 'B3', 'NEW-1', ago(1), `${ago(1)}T08:00:00.000Z`);
old.close();

const many = create('many.db', MIGRATIONS.at(-1).version);
const photos = [];
many.exec('BEGIN');
const addBuilding = many.prepare('INSERT INTO building (id, name, is_home, created_at) VALUES (?, ?, ?, ?)');
for (let n = 1; n <= BUILDINGS; n += 1) addBuilding.run(`building-${n}`, `Mall ${n}`, n === 1 ? 1 : 0, `${ago(DAYS)}T08:00:00.000Z`);
const addParking = many.prepare('INSERT INTO parking (id, building_id, level, lot_number, parked_on, created_at) VALUES (?, ?, ?, ?, ?, ?)');
const addPhoto = many.prepare('INSERT INTO parking_photo (parking_id, position, file_name, added_on) VALUES (?, 1, ?, ?)');
// The newest parking has the highest lot number: 600 is today, 1 is 59 days ago.
for (let lot = DAYS * PER_DAY; lot >= 1; lot -= 1) {
  const index = DAYS * PER_DAY - lot;
  const day = ago(Math.floor(index / PER_DAY));
  const time = `${String(20 - (index % PER_DAY)).padStart(2, '0')}:00:00.000Z`;
  addParking.run(`parking-${lot}`, `building-${(lot % BUILDINGS) + 1}`, 'B1', String(lot), day, `${day}T${time}`);
  if (photos.length < PHOTOS) {
    const file = `photo-${lot}.jpg`;
    addPhoto.run(`parking-${lot}`, file, day);
    photos.push(file);
  }
}
many.exec('COMMIT');
many.close();
writeFileSync(join(folder, 'photos.txt'), `${photos.join('\n')}\n`);
console.log(`Wrote old.db, many.db (${DAYS * PER_DAY} parkings) and photos.txt (${photos.length} names).`);
