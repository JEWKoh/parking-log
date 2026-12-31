import type { HarnessFactory, Harness } from './harness';

const CREATED = '2026-06-01T09:00:00.000Z';

/** One contract suite for every BuildingRepository implementation. */
export function runBuildingContract(factory: HarnessFactory): void {
  describe(`building repository contract (${factory.name})`, () => {
    let h: Harness;

    beforeEach(async () => {
      h = await factory.create();
    });

    afterEach(async () => {
      await h.dispose();
    });

    it('T-BLD-004: adds and lists buildings, and reads one by id', async () => {
      expect(await h.buildings.listBuildings()).toEqual([]);
      await h.buildings.insertBuilding({ id: 'b-1', name: 'Mall One', createdAt: CREATED });
      await h.buildings.insertBuilding({ id: 'b-2', name: 'Harbour Tower', createdAt: CREATED });

      const listed = await h.buildings.listBuildings();
      expect(listed.map((b) => b.name).sort()).toEqual(['Harbour Tower', 'Mall One']);
      const mall = await h.buildings.getBuilding('b-1');
      expect(mall).toEqual({
        id: 'b-1',
        name: 'Mall One',
        isHome: false,
        createdAt: CREATED,
        lastUsedAt: null,
        zones: [],
      });
      expect(await h.buildings.getBuilding('missing')).toBeNull();
    });

    it('T-BLD-007: refuses two names that differ only by case', async () => {
      await h.buildings.insertBuilding({ id: 'b-1', name: 'Mall One', createdAt: CREATED });
      await expect(
        h.buildings.insertBuilding({ id: 'b-2', name: 'mall one', createdAt: CREATED }),
      ).rejects.toMatchObject({ code: 'E_DUPLICATE' });
      expect(await h.buildings.listBuildings()).toHaveLength(1);
    });

    it('T-ZONE-006: refuses a duplicate zone name inside one building but not in another', async () => {
      await h.buildings.insertBuilding({ id: 'b-1', name: 'Mall One', createdAt: CREATED });
      await h.buildings.insertBuilding({ id: 'b-2', name: 'Harbour Tower', createdAt: CREATED });
      await h.buildings.insertZone({ id: 'z-1', buildingId: 'b-1', name: 'Green Zone', createdAt: CREATED });

      await expect(
        h.buildings.insertZone({ id: 'z-2', buildingId: 'b-1', name: 'GREEN zone', createdAt: CREATED }),
      ).rejects.toMatchObject({ code: 'E_DUPLICATE' });
      await h.buildings.insertZone({ id: 'z-3', buildingId: 'b-2', name: 'Green Zone', createdAt: CREATED });

      const mall = await h.buildings.getBuilding('b-1');
      expect(mall?.zones.map((z) => z.name)).toEqual(['Green Zone']);
    });

    it('T-HOME-003: a failed Home change leaves the old Home in place', async () => {
      await h.buildings.insertBuilding({ id: 'b-1', name: 'Mall One', createdAt: CREATED });
      await h.buildings.insertBuilding({ id: 'b-2', name: 'Harbour Tower', createdAt: CREATED });
      await h.buildings.setHome('b-1');

      await expect(h.buildings.setHome('missing')).rejects.toMatchObject({ code: 'E_NOT_FOUND' });

      const homes = (await h.buildings.listBuildings()).filter((b) => b.isHome);
      expect(homes.map((b) => b.id)).toEqual(['b-1']);

      await h.buildings.setHome('b-2');
      const after = (await h.buildings.listBuildings()).filter((b) => b.isHome);
      expect(after.map((b) => b.id)).toEqual(['b-2']);
    });

    it('T-BLD-006: renaming a building to another case of its own name is allowed', async () => {
      await h.buildings.insertBuilding({ id: 'b-1', name: 'Mall One', createdAt: CREATED });
      await h.buildings.renameBuilding('b-1', 'MALL ONE');
      expect((await h.buildings.getBuilding('b-1'))?.name).toBe('MALL ONE');
    });
  });
}
