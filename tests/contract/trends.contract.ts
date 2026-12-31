import { applyVisit, usualLevels, type LevelScore, type Visit } from '@/features/trends';
import { addDays } from '@/shared/date';

import type { TrendsHarness, TrendsHarnessFactory } from './trends-harness';

const CREATED = '2026-01-01T00:00:00.000Z';
const TODAY = '2026-06-15';
/** Records dated before this day are expired (60 days before today). */
const CUTOFF = addDays(TODAY, -60);

interface ParkOptions {
  id: string;
  buildingId?: string;
  zoneId?: string | null;
  level?: string;
  parkedOn: string;
  createdAt?: string;
  lotNumber?: string;
  photos?: readonly string[];
}

async function park(h: TrendsHarness, options: ParkOptions): Promise<void> {
  await h.parkings.insert(
    {
      id: options.id,
      buildingId: options.buildingId ?? 'b-1',
      zoneId: options.zoneId ?? null,
      level: options.level ?? 'B2',
      lotNumber: options.lotNumber ?? 'A-12',
      parkedOn: options.parkedOn,
      createdAt: options.createdAt ?? `${options.parkedOn}T08:00:00.000Z`,
    },
    (options.photos ?? []).map((fileName) => ({ fileName, addedOn: options.parkedOn })),
  );
}

const apply = (scores: readonly LevelScore[], visit: Visit): LevelScore[] => applyVisit(scores, visit);

async function ids(h: TrendsHarness): Promise<string[]> {
  return (await h.parkings.list()).map((row) => row.id).sort();
}

/** One contract suite for the trends reader and the expiry repository, on SQLite and on the fake. */
export function runTrendsContract(factory: TrendsHarnessFactory): void {
  describe(`trends reader and expiry repository contract (${factory.name})`, () => {
    let h: TrendsHarness;

    beforeEach(async () => {
      h = await factory.create();
      await h.buildings.insertBuildingAsHome({ id: 'b-1', name: 'Mall One', createdAt: CREATED });
      await h.buildings.insertBuilding({ id: 'b-2', name: 'Harbour Tower', createdAt: CREATED });
      await h.buildings.insertZone({ id: 'z-1', buildingId: 'b-1', name: 'Green Zone', createdAt: CREATED });
    });

    afterEach(async () => {
      await h.dispose();
    });

    it('T-TREND-019: the reader lists every parking oldest first with the current names and no lot number', async () => {
      await park(h, { id: 'p-3', parkedOn: '2026-06-10', createdAt: '2026-06-10T09:00:00.000Z' });
      await park(h, { id: 'p-1', parkedOn: '2026-06-01', zoneId: 'z-1', level: '3A' });
      await park(h, { id: 'p-2', parkedOn: '2026-06-10', createdAt: '2026-06-10T08:00:00.000Z', buildingId: 'b-2' });
      await h.buildings.renameBuilding('b-2', 'Harbour Tower East');

      const visits = await h.reader.listVisits();
      expect(visits.map((v) => v.id)).toEqual(['p-1', 'p-2', 'p-3']);
      expect(visits[0]).toEqual({
        id: 'p-1',
        buildingId: 'b-1',
        buildingName: 'Mall One',
        isHome: true,
        zoneId: 'z-1',
        zoneName: 'Green Zone',
        level: '3A',
        parkedOn: '2026-06-01',
        createdAt: '2026-06-01T08:00:00.000Z',
      });
      expect(visits[1]).toMatchObject({ buildingName: 'Harbour Tower East', isHome: false, zoneId: null, zoneName: null });
      expect(visits.every((v) => !('lotNumber' in v))).toBe(true);
    });

    it('T-TREND-020: the reader lists the stored memory with the building and zone names', async () => {
      expect(await h.reader.listMemory()).toEqual([]);
      await park(h, { id: 'p-1', parkedOn: '2026-03-01', zoneId: 'z-1', level: 'B2' });
      await park(h, { id: 'p-2', parkedOn: '2026-06-10', level: 'B1', buildingId: 'b-2' });
      await h.expiry.expire(CUTOFF, apply);

      const memory = await h.reader.listMemory();
      expect(memory).toHaveLength(1);
      expect(memory[0]).toMatchObject({
        buildingId: 'b-1',
        buildingName: 'Mall One',
        isHome: true,
        zoneId: 'z-1',
        zoneName: 'Green Zone',
        level: 'B2',
        score: 1,
        lastOn: '2026-03-01',
      });
    });

    it('T-EXP-001: a record on day 60 stays and a record on day 61 is removed with its memory kept', async () => {
      await park(h, { id: 'p-61', parkedOn: addDays(TODAY, -61), level: 'B1' });
      await park(h, { id: 'p-60', parkedOn: addDays(TODAY, -60), level: 'B2' });
      await park(h, { id: 'p-0', parkedOn: TODAY, level: 'B3' });

      const result = await h.expiry.expire(CUTOFF, apply);
      expect(result.count).toBe(1);
      expect(await ids(h)).toEqual(['p-0', 'p-60']);
      const memory = await h.reader.listMemory();
      expect(memory.map((m) => [m.level, m.lastOn])).toEqual([['B1', addDays(TODAY, -61)]]);
    });

    it('T-EXP-003: the most recent parking is kept however old it is, the older ones go', async () => {
      await park(h, { id: 'p-old', parkedOn: '2026-01-10', level: 'B1' });
      await park(h, { id: 'p-newer', parkedOn: '2026-02-01', level: 'B2', createdAt: '2026-02-01T08:00:00.000Z' });
      await park(h, { id: 'p-newest', parkedOn: '2026-02-01', level: 'B3', createdAt: '2026-02-01T09:00:00.000Z' });

      const result = await h.expiry.expire(CUTOFF, apply);
      expect(result.count).toBe(2);
      expect(await ids(h)).toEqual(['p-newest']);

      const again = await h.expiry.expire(CUTOFF, apply);
      expect(again).toEqual({ count: 0, fileNames: [] });
      expect(await ids(h)).toEqual(['p-newest']);
    });

    it('T-EXP-004: records are applied to the memory oldest first, one building at a time', async () => {
      // Inserted newest first on purpose: the order comes from the date and the time added.
      await park(h, { id: 'p-6', parkedOn: '2026-06-01', level: 'KEEP' });
      await park(h, { id: 'p-5', parkedOn: '2026-03-05', level: 'B2', buildingId: 'b-2' });
      await park(h, { id: 'p-4', parkedOn: '2026-03-03', level: 'B2', createdAt: '2026-03-03T10:00:00.000Z' });
      await park(h, { id: 'p-3', parkedOn: '2026-03-03', level: 'B1', createdAt: '2026-03-03T09:00:00.000Z' });
      await park(h, { id: 'p-2', parkedOn: '2026-03-02', level: 'B2' });
      await park(h, { id: 'p-1', parkedOn: '2026-03-01', level: 'B1' });

      const calls: Array<{ on: string; level: string; known: string[] }> = [];
      await h.expiry.expire(CUTOFF, (scores, visit) => {
        calls.push({ on: visit.parkedOn, level: visit.level, known: scores.map((s) => s.level).sort() });
        return applyVisit(scores, visit);
      });
      expect(calls.map((call) => [call.on, call.level])).toEqual([
        ['2026-03-01', 'B1'],
        ['2026-03-02', 'B2'],
        ['2026-03-03', 'B1'],
        ['2026-03-03', 'B2'],
        ['2026-03-05', 'B2'],
      ]);
      // The scores handed over belong to one building only: the second building starts empty.
      expect(calls[4]!.known).toEqual([]);
      expect(calls[3]!.known).toEqual(['B1', 'B2']);

      const expected = ['B1', 'B2', 'B1', 'B2'].reduce<LevelScore[]>(
        (scores, level, i) => applyVisit(scores, { zoneId: null, level, parkedOn: ['2026-03-01', '2026-03-02', '2026-03-03', '2026-03-03'][i]! }),
        [],
      );
      const memory = (await h.reader.listMemory()).filter((m) => m.buildingId === 'b-1');
      expect(memory).toHaveLength(2);
      for (const row of expected) {
        const stored = memory.find((m) => m.level === row.level);
        expect(stored?.score).toBeCloseTo(row.score, 10);
        expect(stored?.lastOn).toBe(row.lastOn);
      }
    });

    it('T-EXP-005: a clean-up that fails halfway changes nothing', async () => {
      await park(h, { id: 'p-1', parkedOn: '2026-03-01', level: 'B1', photos: ['one.jpg'] });
      await park(h, { id: 'p-2', parkedOn: '2026-03-02', level: 'B2' });
      await park(h, { id: 'p-3', parkedOn: '2026-03-03', level: 'B3' });
      await park(h, { id: 'p-4', parkedOn: '2026-06-01', level: 'B4' });
      const listBefore = await h.parkings.list();

      let calls = 0;
      await expect(
        h.expiry.expire(CUTOFF, (scores, visit) => {
          calls += 1;
          if (calls === 3) throw new Error('injected failure');
          return applyVisit(scores, visit);
        }),
      ).rejects.toThrow('injected failure');

      expect(await h.parkings.list()).toEqual(listBefore);
      expect(await h.reader.listMemory()).toEqual([]);
      expect((await h.photos.listForParking('p-1')).map((p) => p.fileName)).toEqual(['one.jpg']);
    });

    it('T-EXP-010: a building keeps its memory on day 180 and loses it on day 181', async () => {
      await park(h, { id: 'p-a', parkedOn: addDays(TODAY, -181), level: 'A1', buildingId: 'b-1' });
      await park(h, { id: 'p-b1', parkedOn: addDays(TODAY, -200), level: 'P', buildingId: 'b-2' });
      await park(h, { id: 'p-b2', parkedOn: addDays(TODAY, -180), level: 'Q', buildingId: 'b-2' });
      await h.buildings.insertBuilding({ id: 'b-3', name: 'Airport', createdAt: CREATED });
      await park(h, { id: 'p-c', parkedOn: addDays(TODAY, -181), level: 'C1', buildingId: 'b-3' });
      await park(h, { id: 'p-new', parkedOn: addDays(TODAY, -2), level: 'N', buildingId: 'b-3' });
      await h.expiry.expire(CUTOFF, apply);
      expect((await h.reader.listMemory()).map((m) => m.level).sort()).toEqual(['A1', 'C1', 'P', 'Q']);

      const removed = await h.expiry.forgetMemoryBefore(addDays(TODAY, -180));
      // Only b-1 goes (last visit day 181). b-2 stays whole: its newest visit is day 180. b-3 stays: it was
      // visited 2 days ago, and that record still exists.
      expect(removed).toBe(1);
      expect((await h.reader.listMemory()).map((m) => [m.buildingId, m.level]).sort()).toEqual([
        ['b-2', 'P'],
        ['b-2', 'Q'],
        ['b-3', 'C1'],
      ]);
    });

    it('T-EXP-020: a saved record counts as a visit, so its building keeps an older memory', async () => {
      await h.buildings.insertBuilding({ id: 'b-3', name: 'Airport', createdAt: CREATED });
      await park(h, { id: 'p-1', parkedOn: addDays(TODAY, -300), level: 'A1', buildingId: 'b-1' });
      await park(h, { id: 'p-2', parkedOn: addDays(TODAY, -2), level: 'A2', buildingId: 'b-1' });
      await park(h, { id: 'p-3', parkedOn: addDays(TODAY, -300), level: 'C1', buildingId: 'b-3' });
      await h.expiry.expire(CUTOFF, apply);

      expect(await h.expiry.forgetMemoryBefore(addDays(TODAY, -2))).toBe(1);
      expect((await h.reader.listMemory()).map((m) => [m.buildingId, m.level])).toEqual([['b-1', 'A1']]);
      expect(await h.expiry.forgetMemoryBefore(addDays(TODAY, -1))).toBe(1);
      expect(await h.reader.listMemory()).toEqual([]);
    });

    it('T-EXP-014: an expired record takes its photo rows with it and its file names come back', async () => {
      await park(h, { id: 'p-1', parkedOn: '2026-03-01', photos: ['one.jpg', 'two.jpg'] });
      await park(h, { id: 'p-2', parkedOn: '2026-06-01', photos: ['three.jpg'] });

      const result = await h.expiry.expire(CUTOFF, apply);
      expect(result).toEqual({ count: 1, fileNames: ['one.jpg', 'two.jpg'] });
      expect(await h.photos.listForParking('p-1')).toEqual([]);
      expect((await h.photos.listForParking('p-2')).map((p) => p.fileName)).toEqual(['three.jpg']);
    });

    it('T-EXP-019: the memory plus the remaining records gives the same cards as all records did', async () => {
      const levels = ['B1', 'B2', 'B1', 'B3', 'B1', 'B2', 'B1', 'B1'];
      const days = [-100, -90, -80, -70, -62, -40, -20, -3].map((d) => addDays(TODAY, d));
      for (const [i, level] of levels.entries()) await park(h, { id: `p-${i}`, parkedOn: days[i]!, level });

      const before = usualLevels([], await h.reader.listVisits(), TODAY, 10);
      expect((await h.expiry.expire(CUTOFF, apply)).count).toBe(5);
      const after = usualLevels(await h.reader.listMemory(), await h.reader.listVisits(), TODAY, 10);
      expect(after.map((l) => [l.level, l.dots])).toEqual(before.map((l) => [l.level, l.dots]));
      for (const [i, line] of after.entries()) expect(line.score).toBeCloseTo(before[i]!.score, 10);
    });
  });
}
