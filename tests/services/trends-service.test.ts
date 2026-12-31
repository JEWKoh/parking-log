import { addDays } from '@/shared/date';

import { localDate } from '../helpers/app';
import { openTestDatabases, type TestDatabases } from '../helpers/node-sqlite-db';
import { createFakeTrendsApp, createSqliteTrendsApp, type TrendsApp } from '../helpers/trends-app';

const TODAY = '2026-06-15';

interface Variant {
  name: 'fake' | 'sqlite';
  make(): Promise<{ app: TrendsApp; dispose(): Promise<void> }>;
}

const variants: Variant[] = [
  {
    name: 'fake',
    make: () => Promise.resolve({ app: createFakeTrendsApp({ now: localDate(2026, 6, 15) }), dispose: () => Promise.resolve() }),
  },
  {
    name: 'sqlite',
    async make() {
      const databases: TestDatabases = await openTestDatabases();
      return { app: createSqliteTrendsApp(databases, { now: localDate(2026, 6, 15) }), dispose: () => databases.cleanup() };
    },
  },
];

describe.each(variants)('trends service on $name', (variant) => {
  let app: TrendsApp;
  let dispose: () => Promise<void>;

  beforeEach(async () => {
    ({ app, dispose } = await variant.make());
  });

  afterEach(async () => {
    await dispose();
  });

  const ago = (days: number): string => addDays(TODAY, -days);

  it('T-TREND-007: a renamed building is counted once and shows its current name', async () => {
    const mall = await app.buildings.addBuilding('Mall One');
    await app.visit({ buildingId: mall.id, level: 'B2', parkedOn: ago(2) });
    await app.visit({ buildingId: mall.id, level: 'B2', parkedOn: ago(1) });
    await app.buildings.renameBuilding(mall.id, 'Mall Prime');

    const overview = await app.trends.overview(28);
    expect(overview.buildingCount).toBe(1);
    expect(overview.topBuildings).toEqual([{ buildingId: mall.id, name: 'Mall Prime', isHome: false, count: 2 }]);
  });

  it('T-TREND-015: the overview counts from the injected clock, with the 28 and 56 day edges', async () => {
    const mall = await app.buildings.addBuilding('Mall One');
    for (const days of [27, 28, 55, 56]) await app.visit({ buildingId: mall.id, level: 'B2', parkedOn: ago(days) });

    const four = await app.trends.overview(28);
    expect(four).toMatchObject({ days: 28, from: ago(27), to: TODAY, total: 1 });
    expect(four.weeks).toHaveLength(4);
    const eight = await app.trends.overview(56);
    expect(eight).toMatchObject({ days: 56, from: ago(55), to: TODAY, total: 3 });
    expect(eight.weeks).toHaveLength(8);

    app.clock.set(localDate(2026, 6, 16));
    expect((await app.trends.overview(28)).total).toBe(0);
  });

  it('T-TREND-016: cards list Home first, then the most recently used, and include a building that only has memory', async () => {
    const home = await app.buildings.addBuildingAsHome('Home Tower');
    const older = await app.buildings.addBuilding('Older Mall');
    const newer = await app.buildings.addBuilding('Newer Mall');
    const memoryOnly = await app.buildings.addBuilding('Memory Plaza');
    await app.visit({ buildingId: memoryOnly.id, level: 'P1', parkedOn: ago(100) });
    await app.visit({ buildingId: home.id, level: 'B1', parkedOn: ago(40) });
    await app.visit({ buildingId: older.id, level: 'B2', parkedOn: ago(5) });
    await app.visit({ buildingId: newer.id, level: 'B3', parkedOn: ago(1) });
    await app.expiry.cleanUp();

    const cards = await app.trends.usualLevels();
    expect(cards.map((card) => card.name)).toEqual(['Home Tower', 'Newer Mall', 'Older Mall', 'Memory Plaza']);
    expect(cards[0]).toMatchObject({ buildingId: home.id, isHome: true });
    expect(cards[3]!.levels.map((line) => line.level)).toEqual(['P1']);
  });

  it('T-TREND-017: a building with no visit and no memory has no card, and a card has at most three lines', async () => {
    await app.buildings.addBuildingAsHome('Home Tower');
    await app.buildings.addBuilding('Never Used');
    const busy = await app.buildings.addBuilding('Busy Mall');
    const zone = await app.buildings.addZone(busy.id, 'Green Zone');
    const one = await app.buildings.addBuilding('One Level');
    // Used before Busy Mall, so its card comes second (most recently used first).
    await app.visit({ buildingId: one.id, level: 'B1', parkedOn: ago(12) });
    for (const [i, level] of ['B1', 'B2', 'B3', 'B4', '3A'].entries()) {
      await app.visit({ buildingId: busy.id, zoneId: zone.id, level, parkedOn: ago(9 - i) });
    }

    const cards = await app.trends.usualLevels();
    expect(cards.map((card) => card.name)).toEqual(['Busy Mall', 'One Level']);
    expect(cards[0]!.levels.map((line) => [line.zoneName, line.level])).toEqual([
      ['Green Zone', '3A'],
      ['Green Zone', 'B4'],
      ['Green Zone', 'B3'],
    ]);
    expect(cards[1]!.levels).toHaveLength(1);
    expect(JSON.stringify(cards)).not.toContain('A-12');
  });

  it('T-TREND-018: the cards do not change with the 4 and 8 week range', async () => {
    const mall = await app.buildings.addBuilding('Mall One');
    await app.visit({ buildingId: mall.id, level: 'B2', parkedOn: ago(40) });
    await app.visit({ buildingId: mall.id, level: 'B3', parkedOn: ago(2) });

    const before = await app.trends.usualLevels();
    await app.trends.overview(28);
    await app.trends.overview(56);
    expect(await app.trends.usualLevels()).toEqual(before);
    expect(before[0]!.levels.map((line) => line.level)).toEqual(['B3', 'B2']);
    expect((await app.trends.overview(28)).total).toBe(1);
  });

  it('T-CHIP-001: the chips are the first three levels of the card, with their zone', async () => {
    const mall = await app.buildings.addBuilding('Mall One');
    const zone = await app.buildings.addZone(mall.id, 'Green Zone');
    for (const [i, level] of ['B1', 'B2', 'B2', 'B3', 'B4'].entries()) {
      await app.visit({ buildingId: mall.id, zoneId: i % 2 === 0 ? zone.id : null, level, parkedOn: ago(10 - i) });
    }

    const chips = await app.trends.chips(mall.id);
    const [card] = await app.trends.usualLevels();
    expect(chips).toHaveLength(3);
    expect(chips.map((chip) => [chip.zoneId, chip.zoneName, chip.level])).toEqual(
      card!.levels.map((line) => [line.zoneId, line.zoneName, line.level]),
    );
    expect(JSON.stringify(chips)).not.toContain('A-12');
  });

  it('T-CHIP-002: a building with no history has no chips', async () => {
    const mall = await app.buildings.addBuilding('Mall One');
    expect(await app.trends.chips(mall.id)).toEqual([]);
    expect(await app.trends.chips('missing-building')).toEqual([]);
  });

  it('T-CHIP-004: chips also come from the memory of records that expired', async () => {
    const mall = await app.buildings.addBuilding('Mall One');
    const other = await app.buildings.addBuilding('Other Tower');
    await app.visit({ buildingId: mall.id, level: 'B7', parkedOn: ago(90) });
    await app.visit({ buildingId: other.id, level: 'B1', parkedOn: ago(1) });
    await app.expiry.cleanUp();
    expect(await app.parking.listParkings()).toHaveLength(1);

    const chips = await app.trends.chips(mall.id);
    expect(chips.map((chip) => chip.level)).toEqual(['B7']);
  });
});
