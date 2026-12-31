import { createSqliteTrendsReader } from '@/features/trends';
import { addDays } from '@/shared/date';
import type { Database } from '@/shared/db/types';

import { localDate } from '../helpers/app';
import { fileTextContains, openTestDatabases, withStatementLog, type TestDatabases } from '../helpers/node-sqlite-db';
import { createFakeTrendsApp, createSqliteTrendsApp } from '../helpers/trends-app';

const TODAY = '2026-06-15';
const ago = (days: number): string => addDays(TODAY, -days);

describe('trends security', () => {
  let dbs: TestDatabases;

  beforeEach(async () => {
    dbs = await openTestDatabases();
  });

  afterEach(async () => {
    await dbs.cleanup();
    jest.restoreAllMocks();
  });

  it('T-SEC-050: the connection the trends reader uses refuses every write, and the reader has no write function', async () => {
    const app = createSqliteTrendsApp(dbs, { now: localDate(2026, 6, 15) });
    const mall = await app.buildings.addBuilding('Mall One');
    await app.visit({ buildingId: mall.id, level: 'B2', parkedOn: ago(90) });
    await app.visit({ buildingId: mall.id, level: 'B3', parkedOn: ago(1) });
    await app.expiry.cleanUp();

    await expect(dbs.read.run('DELETE FROM building_memory')).rejects.toThrow();
    await expect(dbs.read.run('DELETE FROM parking')).rejects.toThrow();
    await expect(dbs.read.run("UPDATE building_memory SET score = 1")).rejects.toThrow();
    await expect(
      dbs.read.run("INSERT INTO building_memory (id, building_id, zone_id, level, score, last_on) VALUES ('m-x', ?, NULL, 'Z9', 1, '2026-01-01')", [mall.id]),
    ).rejects.toThrow();
    expect(await dbs.write.getAll('SELECT level FROM building_memory')).toEqual([{ level: 'B2' }]);
    expect(await dbs.write.getAll('SELECT id FROM parking')).toHaveLength(1);

    expect(Object.keys(createSqliteTrendsReader(dbs)).sort()).toEqual(['listMemory', 'listVisits']);
  });

  it('T-SEC-051: the reader needs only the read connection, sends only SELECT statements and binds every value', async () => {
    const app = createSqliteTrendsApp(dbs, { now: localDate(2026, 6, 15) });
    const mall = await app.buildings.addBuilding("Mall'; DROP TABLE parking; --");
    await app.visit({ buildingId: mall.id, level: 'B2', parkedOn: ago(90) });
    await app.visit({ buildingId: mall.id, level: 'B3', parkedOn: ago(1) });
    await app.expiry.cleanUp();

    const logged = withStatementLog(dbs.read);
    const readerOnly: { read: Database } = { read: logged.db };
    const reader = createSqliteTrendsReader(readerOnly);
    expect((await reader.listVisits()).map((v) => v.buildingName)).toEqual(["Mall'; DROP TABLE parking; --"]);
    expect(await reader.listMemory()).toHaveLength(1);

    expect(logged.statements.length).toBeGreaterThan(0);
    for (const statement of logged.statements) {
      expect(statement).toMatch(/^\s*SELECT\b/i);
      expect(statement).not.toContain('DROP TABLE');
    }
    expect(await dbs.write.getAll("SELECT name FROM sqlite_master WHERE name = 'parking'")).toHaveLength(1);
  });

  it('T-SEC-052: the text of an expired record is not in the database file or the -wal file after the clean-up', async () => {
    const app = createSqliteTrendsApp(dbs, { now: localDate(2026, 6, 15) });
    const mall = await app.buildings.addBuilding('Mall One');
    await app.visit({ buildingId: mall.id, level: 'B2', parkedOn: ago(90), lotNumber: 'ZEBRA-LOT-9917', photos: ['zebra-photo-1.jpg'] });
    await app.visit({ buildingId: mall.id, level: 'B3', parkedOn: ago(1), lotNumber: 'KEPT-LOT-1' });
    expect(fileTextContains(dbs.path, 'ZEBRA-LOT-9917')).toBe(true);
    expect(fileTextContains(dbs.path, 'zebra-photo-1.jpg')).toBe(true);

    await app.expiry.cleanUp();

    expect(fileTextContains(dbs.path, 'ZEBRA-LOT-9917')).toBe(false);
    expect(fileTextContains(dbs.path, 'zebra-photo-1.jpg')).toBe(false);
    expect(fileTextContains(dbs.path, 'KEPT-LOT-1')).toBe(true);
  });

  it('T-SEC-053: the text of a forgotten memory is not in the database file or the -wal file', async () => {
    const app = createSqliteTrendsApp(dbs, { now: localDate(2026, 6, 15) });
    const mall = await app.buildings.addBuilding('Mall One');
    const other = await app.buildings.addBuilding('Other Tower');
    await app.visit({ buildingId: mall.id, level: 'QUAGGA-LEVEL-55', parkedOn: ago(90) });
    await app.visit({ buildingId: other.id, level: 'B1', parkedOn: ago(1) });
    await app.expiry.cleanUp();
    expect((await dbs.write.getAll('SELECT level FROM building_memory')).map((r) => r.level)).toEqual(['QUAGGA-LEVEL-55']);
    expect(fileTextContains(dbs.path, 'QUAGGA-LEVEL-55')).toBe(true);

    // 100 days later the last visit to Mall One is 190 days old.
    app.clock.set(localDate(2026, 9, 23));
    await app.visit({ buildingId: other.id, level: 'B2', parkedOn: '2026-09-22' });
    await app.expiry.cleanUp();

    expect(await dbs.write.getAll('SELECT level FROM building_memory WHERE building_id = ?', [mall.id])).toEqual([]);
    expect(fileTextContains(dbs.path, 'QUAGGA-LEVEL-55')).toBe(false);
  });

  it('T-SEC-054: reading trends and cleaning up write nothing to the console', async () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((name) => jest.spyOn(console, name).mockImplementation(() => undefined));
    const app = createFakeTrendsApp({ now: localDate(2026, 6, 15) });
    const mall = await app.buildings.addBuilding('Secret Mall');
    await app.visit({ buildingId: mall.id, level: 'SECRET-LEVEL', parkedOn: ago(90), lotNumber: 'SECRET-LOT' });
    await app.visit({ buildingId: mall.id, level: 'B1', parkedOn: ago(1) });

    await app.expiry.cleanUp();
    await app.trends.overview(28);
    await app.trends.overview(56);
    await app.trends.usualLevels();
    await app.trends.chips(mall.id);

    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
  });
});
