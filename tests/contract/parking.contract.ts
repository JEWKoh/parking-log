import type { Parking } from '@/features/parking/types';

import type { Harness, HarnessFactory } from './harness';

const CREATED = '2026-06-01T09:00:00.000Z';

function parking(overrides: Partial<Parking> = {}): Parking {
  return {
    id: 'p-1',
    buildingId: 'b-1',
    zoneId: null,
    level: 'B2',
    lotNumber: 'A-12',
    parkedOn: '2026-06-10',
    createdAt: '2026-06-10T08:00:00.000Z',
    ...overrides,
  };
}

/** One contract suite for every ParkingRepository implementation. */
export function runParkingContract(factory: HarnessFactory): void {
  describe(`parking repository contract (${factory.name})`, () => {
    let h: Harness;

    beforeEach(async () => {
      h = await factory.create();
      await h.buildings.insertBuilding({ id: 'b-1', name: 'Mall One', createdAt: CREATED });
      await h.buildings.insertBuilding({ id: 'b-2', name: 'Harbour Tower', createdAt: CREATED });
      await h.buildings.insertZone({ id: 'z-1', buildingId: 'b-1', name: 'Green Zone', createdAt: CREATED });
      await h.buildings.insertZone({ id: 'z-2', buildingId: 'b-2', name: 'Blue Zone', createdAt: CREATED });
    });

    afterEach(async () => {
      await h.dispose();
    });

    it('T-PARK-002: creates, reads, updates, lists and deletes parkings', async () => {
      await h.parkings.insert(parking({ id: 'p-1', zoneId: 'z-1' }));
      expect(await h.parkings.get('p-1')).toEqual(parking({ id: 'p-1', zoneId: 'z-1' }));
      expect(await h.parkings.get('missing')).toBeNull();

      await h.parkings.update(parking({ id: 'p-1', zoneId: 'z-1', lotNumber: '007' }));
      expect((await h.parkings.get('p-1'))?.lotNumber).toBe('007');
      await expect(h.parkings.update(parking({ id: 'missing' }))).rejects.toMatchObject({
        code: 'E_NOT_FOUND',
      });

      await h.parkings.insert(
        parking({ id: 'p-2', parkedOn: '2026-06-12', createdAt: '2026-06-12T08:00:00.000Z' }),
      );
      await h.parkings.insert(
        parking({ id: 'p-3', parkedOn: '2026-06-12', createdAt: '2026-06-12T09:00:00.000Z' }),
      );
      const list = await h.parkings.list();
      expect(list.map((p) => p.id)).toEqual(['p-3', 'p-2', 'p-1']);
      expect(list[2]).toMatchObject({ buildingName: 'Mall One', zoneName: 'Green Zone' });
      expect(list[0]).toMatchObject({ buildingName: 'Mall One', zoneName: null });

      await h.parkings.delete('p-2');
      expect((await h.parkings.list()).map((p) => p.id)).toEqual(['p-3', 'p-1']);
      await expect(h.parkings.delete('p-2')).rejects.toMatchObject({ code: 'E_NOT_FOUND' });
    });

    it('T-PARK-009: refuses a parking whose building does not exist', async () => {
      await expect(h.parkings.insert(parking({ buildingId: 'missing' }))).rejects.toThrow();
      expect(await h.parkings.list()).toEqual([]);
    });

    it('T-PARK-012: refuses a lot number over 20 characters and accepts 20', async () => {
      await expect(h.parkings.insert(parking({ lotNumber: 'L'.repeat(21) }))).rejects.toThrow();
      await h.parkings.insert(parking({ lotNumber: 'L'.repeat(20) }));
      expect(await h.parkings.list()).toHaveLength(1);
    });

    it('T-ZONE-015: refuses a parking whose zone belongs to another building', async () => {
      await expect(h.parkings.insert(parking({ buildingId: 'b-1', zoneId: 'z-2' }))).rejects.toThrow();
      expect(await h.parkings.list()).toEqual([]);
    });

    it('T-BLD-011: a building used by a parking cannot be deleted and stays', async () => {
      await h.parkings.insert(parking());
      await expect(h.buildings.deleteBuilding('b-1')).rejects.toMatchObject({ code: 'E_IN_USE' });
      expect(await h.buildings.getBuilding('b-1')).not.toBeNull();
      expect((await h.buildings.getBuilding('b-1'))?.zones).toHaveLength(1);
    });

    it('T-ZONE-010: a zone used by a parking cannot be deleted and stays', async () => {
      await h.parkings.insert(parking({ zoneId: 'z-1' }));
      await expect(h.buildings.deleteZone('z-1')).rejects.toMatchObject({ code: 'E_IN_USE' });
      expect((await h.buildings.getBuilding('b-1'))?.zones).toHaveLength(1);
    });

    it('T-BLD-010: an unused building is deleted together with its zones', async () => {
      await h.buildings.deleteBuilding('b-2');
      expect(await h.buildings.getBuilding('b-2')).toBeNull();
      await expect(
        h.buildings.insertZone({ id: 'z-9', buildingId: 'b-2', name: 'Late Zone', createdAt: CREATED }),
      ).rejects.toThrow();
    });

    it('T-BLD-013: reports the newest parking time as lastUsedAt', async () => {
      await h.parkings.insert(parking({ id: 'p-1', createdAt: '2026-06-10T08:00:00.000Z' }));
      await h.parkings.insert(parking({ id: 'p-2', createdAt: '2026-06-11T08:00:00.000Z' }));
      expect((await h.buildings.getBuilding('b-1'))?.lastUsedAt).toBe('2026-06-11T08:00:00.000Z');
      expect((await h.buildings.getBuilding('b-2'))?.lastUsedAt).toBeNull();
    });

    it('T-LEVEL-001: lists recent levels at a building, most recent first, without repeats', async () => {
      await h.parkings.insert(parking({ id: 'p-1', level: '3', parkedOn: '2026-06-01', createdAt: '2026-06-01T08:00:00.000Z' }));
      await h.parkings.insert(parking({ id: 'p-2', level: 'B2', parkedOn: '2026-06-02', createdAt: '2026-06-02T08:00:00.000Z' }));
      await h.parkings.insert(parking({ id: 'p-3', level: '3', parkedOn: '2026-06-03', createdAt: '2026-06-03T08:00:00.000Z' }));
      await h.parkings.insert(parking({ id: 'p-4', buildingId: 'b-2', level: '9', parkedOn: '2026-06-04', createdAt: '2026-06-04T08:00:00.000Z' }));
      expect(await h.parkings.recentLevels('b-1', 5)).toEqual(['3', 'B2']);
      expect(await h.parkings.recentLevels('b-1', 1)).toEqual(['3']);
    });
  });
}
