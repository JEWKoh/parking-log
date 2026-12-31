import type { ExpiryRepository } from '@/features/parking';
import type { PhotoStore } from '@/features/photos';
import { addDays } from '@/shared/date';

import { localDate } from '../helpers/app';
import { openTestDatabases, type TestDatabases } from '../helpers/node-sqlite-db';
import { createFakeTrendsApp, createSqliteTrendsApp, type TrendsApp, type TrendsAppOptions } from '../helpers/trends-app';

const TODAY = '2026-06-15';

interface Variant {
  name: 'fake' | 'sqlite';
  make(options: TrendsAppOptions): Promise<{ app: TrendsApp; databases: TestDatabases | null; dispose(): Promise<void> }>;
}

const variants: Variant[] = [
  {
    name: 'fake',
    make: (options) =>
      Promise.resolve({ app: createFakeTrendsApp({ now: localDate(2026, 6, 15), ...options }), databases: null, dispose: () => Promise.resolve() }),
  },
  {
    name: 'sqlite',
    async make(options) {
      const databases = await openTestDatabases();
      return {
        app: createSqliteTrendsApp(databases, { now: localDate(2026, 6, 15), ...options }),
        databases,
        dispose: () => databases.cleanup(),
      };
    },
  },
];

describe.each(variants)('record expiry on $name', (variant) => {
  let app: TrendsApp;
  let databases: TestDatabases | null;
  let dispose: () => Promise<void>;

  async function start(options: TrendsAppOptions = {}): Promise<void> {
    ({ app, databases, dispose } = await variant.make(options));
  }

  afterEach(async () => {
    await dispose();
  });

  const ago = (days: number): string => addDays(TODAY, -days);

  async function remainingIds(): Promise<string[]> {
    return (await app.parking.listParkings()).flatMap((group) => group.items.map((item) => item.id)).sort();
  }

  it('T-EXP-002: the cut-off follows the injected clock across a year end', async () => {
    await start();
    app.clock.set(localDate(2027, 2, 15));
    const mall = await app.buildings.addBuilding('Mall One');
    await app.visit({ buildingId: mall.id, level: 'B1', parkedOn: '2026-12-16' });
    await app.visit({ buildingId: mall.id, level: 'B2', parkedOn: '2026-12-17' });
    await app.visit({ buildingId: mall.id, level: 'B3', parkedOn: '2027-02-10' });

    const result = await app.expiry.cleanUp();
    expect(result.expired).toBe(1);
    expect(await remainingIds()).toEqual(['visit-2', 'visit-3']);
  });

  it('T-EXP-006: when the clean-up fails the records, the memory and the photo files stay', async () => {
    const broken = (repository: ExpiryRepository): ExpiryRepository => ({
      ...repository,
      expire: () => Promise.reject(new Error('injected failure')),
    });
    await start({ wrapExpiryRepository: broken });
    const mall = await app.buildings.addBuilding('Mall One');
    await app.visit({ buildingId: mall.id, level: 'B1', parkedOn: ago(90), photos: ['old-1.jpg'] });
    await app.visit({ buildingId: mall.id, level: 'B2', parkedOn: ago(1) });

    await expect(app.expiry.cleanUp()).rejects.toThrow('injected failure');
    expect(await remainingIds()).toEqual(['visit-1', 'visit-2']);
    expect(await app.store.list()).toEqual(['old-1.jpg']);
    expect((await app.trends.usualLevels())[0]!.levels.map((line) => line.level)).toEqual(['B2', 'B1']);
  });

  it('T-EXP-007: a card shows the same levels, dots and trends before and after its records expire', async () => {
    await start();
    const mall = await app.buildings.addBuilding('Mall One');
    const levels = ['B1', 'B2', 'B1', 'B3', 'B1', 'B2', 'B1', 'B1'];
    const days = [100, 90, 80, 70, 62, 40, 20, 3];
    for (const [i, level] of levels.entries()) await app.visit({ buildingId: mall.id, level, parkedOn: ago(days[i]!) });

    const before = await app.trends.usualLevels();
    expect((await app.expiry.cleanUp()).expired).toBe(5);
    const after = await app.trends.usualLevels();
    expect(after.map((c) => c.levels.map((l) => [l.level, l.dots, l.trend]))).toEqual(
      before.map((c) => c.levels.map((l) => [l.level, l.dots, l.trend])),
    );
    expect(after[0]!.levels.map((l) => l.score)).toEqual(before[0]!.levels.map((l) => expect.closeTo(l.score, 10)));
  });

  it('T-EXP-008: editing a saved parking corrects the card at once', async () => {
    await start();
    const mall = await app.buildings.addBuilding('Mall One');
    const other = await app.buildings.addBuilding('Other Tower');
    await app.visit({ buildingId: mall.id, level: 'B2', parkedOn: ago(90) });
    await app.visit({ buildingId: other.id, level: 'B1', parkedOn: ago(30) });
    await app.expiry.cleanUp();
    const saved = await app.parking.createParking({
      buildingId: mall.id,
      zoneId: null,
      level: 'B2',
      lotNumber: 'A-12',
      parkedOn: ago(5),
    });
    const [first] = (await app.trends.usualLevels()).filter((card) => card.buildingId === mall.id);
    expect(first!.levels.map((l) => [l.level, l.dots])).toEqual([['B2', 2]]);

    await app.parking.updateParking(saved.id, { buildingId: mall.id, zoneId: null, level: 'B5', lotNumber: 'A-12', parkedOn: ago(5) });
    const [second] = (await app.trends.usualLevels()).filter((card) => card.buildingId === mall.id);
    expect(second!.levels.map((l) => [l.level, l.dots])).toEqual([['B5', 1], ['B2', 1]]);
  });

  it('T-EXP-009: deleting a saved parking corrects the card at once', async () => {
    await start();
    const mall = await app.buildings.addBuilding('Mall One');
    const other = await app.buildings.addBuilding('Other Tower');
    await app.visit({ buildingId: mall.id, level: 'B2', parkedOn: ago(90) });
    await app.visit({ buildingId: other.id, level: 'B1', parkedOn: ago(30) });
    await app.expiry.cleanUp();
    const saved = await app.parking.createParking({ buildingId: mall.id, zoneId: null, level: 'B5', lotNumber: 'A-12', parkedOn: ago(5) });
    const cardOf = async () => (await app.trends.usualLevels()).find((card) => card.buildingId === mall.id);
    await expect(cardOf()).resolves.toMatchObject({ levels: [{ level: 'B5' }, { level: 'B2' }] });

    await app.parking.deleteParking(saved.id);
    const card = await cardOf();
    expect(card!.levels.map((l) => [l.level, l.dots])).toEqual([['B2', 1]]);
  });

  it('T-EXP-011: deleting a building removes its memory', async () => {
    await start();
    const mall = await app.buildings.addBuilding('Mall One');
    const other = await app.buildings.addBuilding('Other Tower');
    await app.visit({ buildingId: mall.id, level: 'B2', parkedOn: ago(90) });
    await app.visit({ buildingId: other.id, level: 'B1', parkedOn: ago(1) });
    await app.expiry.cleanUp();
    expect((await app.trends.usualLevels()).map((card) => card.name)).toEqual(['Other Tower', 'Mall One']);

    await app.buildings.deleteBuilding(mall.id);
    expect((await app.trends.usualLevels()).map((card) => card.name)).toEqual(['Other Tower']);
    if (databases) {
      const row = await databases.write.getFirst('SELECT COUNT(*) AS n FROM building_memory WHERE building_id = ?', [mall.id]);
      expect(Number(row?.n)).toBe(0);
    } else {
      expect(app.data!.memory.filter((row) => row.buildingId === mall.id)).toEqual([]);
    }
  });

  it('T-EXP-012: the photo files go after the database change, never before', async () => {
    const events: string[] = [];
    let seenBy: (fileName: string) => Promise<boolean> = () => Promise.resolve(true);
    const watchStore = (store: PhotoStore): PhotoStore => ({
      ...store,
      async remove(fileName) {
        events.push(`file ${fileName} (record ${(await seenBy(fileName)) ? 'still there' : 'gone'})`);
        await store.remove(fileName);
      },
    });
    const watchRepository = (repository: ExpiryRepository): ExpiryRepository => ({
      ...repository,
      async expire(cutoff, apply) {
        const result = await repository.expire(cutoff, apply);
        events.push('database');
        return result;
      },
    });
    await start({ wrapStore: watchStore, wrapExpiryRepository: watchRepository });
    seenBy = async () => (await app.parkingRepository.get('visit-1')) !== null;
    const mall = await app.buildings.addBuilding('Mall One');
    await app.visit({ buildingId: mall.id, level: 'B1', parkedOn: ago(90), photos: ['old-1.jpg', 'old-2.jpg'] });
    await app.visit({ buildingId: mall.id, level: 'B2', parkedOn: ago(1), photos: ['new-1.jpg'] });

    await app.expiry.cleanUp();
    expect(events).toEqual(['database', 'file old-1.jpg (record gone)', 'file old-2.jpg (record gone)']);
    expect(await app.store.list()).toEqual(['new-1.jpg']);
  });

  it('T-EXP-013: a photo file that cannot be removed does not stop the clean-up', async () => {
    const stuck = (store: PhotoStore): PhotoStore => ({
      ...store,
      async remove(fileName) {
        if (fileName === 'old-1.jpg') throw new Error('file is gone');
        await store.remove(fileName);
      },
    });
    await start({ wrapStore: stuck });
    const mall = await app.buildings.addBuilding('Mall One');
    await app.visit({ buildingId: mall.id, level: 'B1', parkedOn: ago(90), photos: ['old-1.jpg', 'old-2.jpg'] });
    await app.visit({ buildingId: mall.id, level: 'B2', parkedOn: ago(1) });

    await expect(app.expiry.cleanUp()).resolves.toMatchObject({ expired: 1 });
    expect(await remainingIds()).toEqual(['visit-2']);
    expect(await app.store.list()).toEqual(['old-1.jpg']);
  });

  it('T-EXP-018: the clean-up reports what it removed and does nothing when nothing is old', async () => {
    await start();
    const mall = await app.buildings.addBuilding('Mall One');
    await app.visit({ buildingId: mall.id, level: 'B1', parkedOn: ago(10) });
    expect(await app.expiry.cleanUp()).toEqual({ expired: 0, forgotten: 0 });

    const far = await app.buildings.addBuilding('Far Plaza');
    await app.visit({ buildingId: far.id, level: 'F1', parkedOn: ago(200) });
    await app.visit({ buildingId: mall.id, level: 'B2', parkedOn: ago(200) });
    await app.visit({ buildingId: mall.id, level: 'B3', parkedOn: ago(100) });
    // Three records expire. Far Plaza was last visited 200 days ago, so its memory is forgotten at once.
    // Mall One was last visited 100 days ago, so its memory stays.
    expect(await app.expiry.cleanUp()).toEqual({ expired: 3, forgotten: 1 });
    expect((await app.trends.usualLevels()).map((card) => card.name)).toEqual(['Mall One']);
    expect(await app.expiry.cleanUp()).toEqual({ expired: 0, forgotten: 0 });
  });
});
