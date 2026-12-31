import { lintCases } from './helpers';

jest.setTimeout(120_000);

const HEAD = "import type { Database } from '@/shared/db/types';\n";

describe('lint rules fail on bad examples and pass on good ones', () => {
  it('T-SEC-006: the no-console rule fails on a console call in src', () => {
    const path = 'src/features/parking/show.ts';
    const [bad, good] = lintCases([
      { code: "export function show(): void {\n  console.log('x');\n}\n", path },
      { code: 'export function show(): number {\n  return 1;\n}\n', path },
    ]);
    expect(bad).not.toEqual([]);
    expect(good).toEqual([]);
  });

  it('T-SEC-009: fetch, XMLHttpRequest and WebSocket fail in src', () => {
    const path = 'src/features/parking/net.ts';
    const results = lintCases([
      { code: "export const load = () => fetch('https://example.invalid');\n", path },
      { code: 'export const request = new XMLHttpRequest();\n', path },
      { code: "export const socket = new WebSocket('wss://example.invalid');\n", path },
      { code: 'export const value = 1;\n', path },
    ]);
    for (const bad of results.slice(0, 3)) expect(bad).not.toEqual([]);
    expect(results[3]).toEqual([]);
  });

  it('T-SEC-010: expo-sqlite fails in a screen or a service and passes in src/shared/db', () => {
    const code = "import * as SQLite from 'expo-sqlite';\nexport const sqlite = SQLite;\n";
    const [screen, service, shared] = lintCases([
      { code, path: 'src/app/screen.tsx' },
      { code, path: 'src/features/parking/service.ts' },
      { code, path: 'src/shared/db/adapter.ts' },
    ]);
    expect(screen).not.toEqual([]);
    expect(service).not.toEqual([]);
    expect(shared).toEqual([]);
  });

  it('T-SEC-011: building SQL with a template, a concatenation or a raw exec fails', () => {
    const path = 'src/features/parking/sqlite-repository.ts';
    const results = lintCases([
      { code: HEAD + "export function find(db: Database, id: string) {\n  return db.getAll(`SELECT * FROM parking WHERE id = '${id}'`);\n}\n", path },
      { code: HEAD + "export function find(db: Database, id: string) {\n  return db.getAll('SELECT * FROM parking WHERE id = ' + id);\n}\n", path },
      { code: HEAD + "export function wipe(db: Database) {\n  return db.execBatch('DELETE FROM parking');\n}\n", path },
      { code: HEAD + "export function find(db: Database, id: string) {\n  return db.getAll('SELECT * FROM parking WHERE id = ?', [id]);\n}\n", path },
      { code: HEAD + "export function migrate(db: Database) {\n  return db.execBatch('CREATE TABLE t (id TEXT) STRICT;');\n}\n", path: 'src/shared/db/migrations.ts' },
    ]);
    for (const bad of results.slice(0, 3)) expect(bad).not.toEqual([]);
    expect(results[3]).toEqual([]);
    expect(results[4]).toEqual([]);
  });

  it('T-SEC-012: importing expo-media-library fails', () => {
    const path = 'src/features/parking/gallery.ts';
    const results = lintCases(
      ['expo-media-library', 'expo-media-library/legacy'].map((source) => ({
        code: `import { saveToLibraryAsync } from '${source}';\nexport const save = saveToLibraryAsync;\n`,
        path,
      })),
    );
    for (const bad of results) expect(bad).not.toEqual([]);
  });

  it("T-ARC-001: importing another module's internals fails and its index passes", () => {
    const path = 'src/features/buildings/use-parking.ts';
    const results = lintCases([
      { code: "import { createParkingService } from '@/features/parking/service';\nexport const make = createParkingService;\n", path },
      { code: "import { createSqliteParkingRepository } from '../parking/sqlite-repository';\nexport const make = createSqliteParkingRepository;\n", path },
      { code: "import { createParkingService } from '@/features/parking';\nexport const make = createParkingService;\n", path },
      { code: "import { rules } from './rules';\nexport const copy = rules;\n", path: 'src/features/buildings/service.ts' },
    ]);
    expect(results[0]).not.toEqual([]);
    expect(results[1]).not.toEqual([]);
    expect(results[2]).toEqual([]);
    expect(results[3]).toEqual([]);
  });

  it('T-ARC-002: a service importing Expo or a screen importing a repository fails', () => {
    const results = lintCases([
      { code: "import { documentDirectory } from 'expo-file-system';\nexport const folder = documentDirectory;\n", path: 'src/features/parking/service.ts' },
      { code: "import { createSqliteParkingRepository } from '@/features/parking/sqlite-repository';\nexport default createSqliteParkingRepository;\n", path: 'src/app/(tabs)/index.tsx' },
      { code: "import { createParkingService } from '@/features/parking';\nexport default createParkingService;\n", path: 'src/app/(tabs)/index.tsx' },
    ]);
    expect(results[0]).not.toEqual([]);
    expect(results[1]).not.toEqual([]);
    expect(results[2]).toEqual([]);
  });
});
