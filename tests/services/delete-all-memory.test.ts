import { deleteAllData } from '@/features/parking';
import { addDays } from '@/shared/date';

import { localDate } from '../helpers/app';
import { createNodeSqliteOpener, fileTextContains, openTestDatabases, type TestDatabases } from '../helpers/node-sqlite-db';
import { createSqliteTrendsApp, type TrendsApp } from '../helpers/trends-app';

const TODAY = '2026-06-15';
const ago = (days: number): string => addDays(TODAY, -days);

describe('delete all my data with scores', () => {
  let dbs: TestDatabases;
  let app: TrendsApp;

  beforeEach(async () => {
    dbs = await openTestDatabases();
    app = createSqliteTrendsApp(dbs, { now: localDate(2026, 6, 15) });
    const mall = await app.buildings.addBuilding('Zebra Mall Nine');
    const other = await app.buildings.addBuilding('Other Tower');
    await app.visit({ buildingId: mall.id, level: 'ZEBRA-LEVEL-77', parkedOn: ago(90), photos: ['old-1.jpg'] });
    await app.visit({ buildingId: other.id, level: 'B1', parkedOn: ago(1), photos: ['new-1.jpg', 'new-2.jpg'] });
    await app.expiry.cleanUp();
  });

  afterEach(async () => {
    await dbs.cleanup();
  });

  async function count(table: string): Promise<number> {
    const row = await dbs.write.getFirst(`SELECT COUNT(*) AS n FROM ${table}`);
    return Number(row?.n);
  }

  it('T-DATA-020: the memory rows are removed and their text is not readable in the database files', async () => {
    expect(await count('building_memory')).toBe(1);
    expect(fileTextContains(dbs.path, 'ZEBRA-LEVEL-77')).toBe(true);

    await deleteAllData(dbs.write, createNodeSqliteOpener(dbs.path), app.store);

    expect(await count('building_memory')).toBe(0);
    expect(await count('building')).toBe(0);
    expect(fileTextContains(dbs.path, 'ZEBRA-LEVEL-77')).toBe(false);
    expect(fileTextContains(dbs.path, 'Zebra Mall Nine')).toBe(false);
    expect(await app.trends.usualLevels()).toEqual([]);
  });

  it('T-DATA-021: the scores, the photo rows and the photo files all go together', async () => {
    expect(await app.store.list()).toEqual(['new-1.jpg', 'new-2.jpg']);
    expect(await count('parking_photo')).toBe(2);

    await deleteAllData(dbs.write, createNodeSqliteOpener(dbs.path), app.store);

    expect(await app.store.list()).toEqual([]);
    expect(await count('parking_photo')).toBe(0);
    expect(await count('building_memory')).toBe(0);
    expect(await count('parking')).toBe(0);
  });
});
