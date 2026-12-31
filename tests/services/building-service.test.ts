import { BUILDING_NAME_MAX, ZONE_NAME_MAX } from '@/shared/constants';

import { createFakeApp, createSqliteApp, localDate, type TestApp } from '../helpers/app';
import { failingAfter, openTestDatabases } from '../helpers/node-sqlite-db';

async function park(app: TestApp, buildingId: string, zoneId: string | null = null, parkedOn = '2026-06-15'): Promise<void> {
  await app.parking.createParking({ buildingId, zoneId, level: 'B2', lotNumber: 'A-12', parkedOn });
}

describe('building service', () => {
  let app: TestApp;

  beforeEach(() => {
    app = createFakeApp({ now: localDate(2026, 6, 15) });
  });

  it('T-BLD-001: adding "  Mall   One " saves the name "Mall One" with a new id', async () => {
    const building = await app.buildings.addBuilding('  Mall   One ');
    expect(building).toMatchObject({
      id: 'id-1',
      name: 'Mall One',
      isHome: false,
      zones: [],
      createdAt: app.clock.now().toISOString(),
    });
    expect((await app.buildings.listBuildings()).map((b) => b.name)).toEqual(['Mall One']);
  });

  it('T-BLD-002: an empty and a too long name are refused, the longest name is accepted', async () => {
    for (const name of ['', '   ', 'N'.repeat(BUILDING_NAME_MAX + 1)]) {
      await expect(app.buildings.addBuilding(name)).rejects.toMatchObject({
        code: 'E_VALIDATION',
        field: 'name',
      });
    }
    await expect(app.buildings.addBuilding('N'.repeat(BUILDING_NAME_MAX))).resolves.toMatchObject({
      name: 'N'.repeat(BUILDING_NAME_MAX),
    });
  });

  it('T-BLD-003: a new app holds no buildings and no zones', async () => {
    expect(await app.buildings.listBuildings()).toEqual([]);
    expect(await app.buildings.searchBuildings('')).toEqual({ buildings: [], addOffer: null });
  });

  it('T-BLD-005: a name equal to a saved one ignoring case and spaces is refused', async () => {
    await app.buildings.addBuilding('Mall One');
    for (const name of ['mall one', ' MALL  ONE ']) {
      await expect(app.buildings.addBuilding(name)).rejects.toMatchObject({ code: 'E_DUPLICATE' });
    }
    expect(await app.buildings.listBuildings()).toHaveLength(1);
  });

  it('T-BLD-006: renaming a building to a different case of its own name is allowed', async () => {
    const mall = await app.buildings.addBuilding('Mall One');
    await app.buildings.renameBuilding(mall.id, 'MALL one');
    expect((await app.buildings.getBuilding(mall.id))?.name).toBe('MALL one');
  });

  it('T-BLD-008: after a rename an existing parking record shows the new building name', async () => {
    const mall = await app.buildings.addBuilding('Mall One');
    await park(app, mall.id);
    await app.buildings.renameBuilding(mall.id, 'Mall Uno');
    const groups = await app.parking.listParkings();
    expect(groups[0]?.items[0]?.buildingName).toBe('Mall Uno');
  });

  it('T-BLD-009: a rename to an existing name is refused and the old name stays', async () => {
    const mall = await app.buildings.addBuilding('Mall One');
    await app.buildings.addBuilding('Harbour Tower');
    await expect(app.buildings.renameBuilding(mall.id, ' harbour  tower')).rejects.toMatchObject({
      code: 'E_DUPLICATE',
    });
    await expect(app.buildings.renameBuilding(mall.id, '  ')).rejects.toMatchObject({
      code: 'E_VALIDATION',
    });
    expect((await app.buildings.getBuilding(mall.id))?.name).toBe('Mall One');
  });

  it('T-BLD-010: an unused building is deleted together with its zones', async () => {
    const mall = await app.buildings.addBuilding('Mall One');
    await app.buildings.addZone(mall.id, 'Green Zone');
    await app.buildings.deleteBuilding(mall.id);
    expect(await app.buildings.getBuilding(mall.id)).toBeNull();
    expect(await app.buildings.listBuildings()).toEqual([]);
  });

  it('T-BLD-011: a building used by a parking is refused with E_IN_USE and stays', async () => {
    const mall = await app.buildings.addBuilding('Mall One');
    await park(app, mall.id);
    await expect(app.buildings.deleteBuilding(mall.id)).rejects.toMatchObject({ code: 'E_IN_USE' });
    expect(await app.buildings.getBuilding(mall.id)).not.toBeNull();
  });

  it('T-BLD-013: order is Home, then most recently used, then never-used newest first', async () => {
    const alpha = await app.buildings.addBuilding('Alpha');
    app.clock.advanceMinutes(1);
    const bravo = await app.buildings.addBuilding('Bravo');
    app.clock.advanceMinutes(1);
    const charlie = await app.buildings.addBuilding('Charlie');
    app.clock.advanceMinutes(1);
    await app.buildings.addBuilding('Delta');
    app.clock.advanceMinutes(1);
    await app.buildings.addBuilding('Echo');
    await app.buildings.setHome(alpha.id);
    app.clock.advanceMinutes(1);
    await park(app, charlie.id);
    app.clock.advanceMinutes(1);
    await park(app, bravo.id);

    const names = (await app.buildings.listBuildings()).map((b) => b.name);
    expect(names).toEqual(['Alpha', 'Bravo', 'Charlie', 'Echo', 'Delta']);
  });

  it('T-BLD-014: the filter matches names ignoring case and extra spaces', async () => {
    await app.buildings.addBuilding('Mall One');
    await app.buildings.addBuilding('Harbour Tower');
    await app.buildings.addBuilding('Mall Two');
    expect((await app.buildings.searchBuildings('MALL')).buildings.map((b) => b.name).sort()).toEqual([
      'Mall One',
      'Mall Two',
    ]);
    expect((await app.buildings.searchBuildings('  mall   one ')).buildings.map((b) => b.name)).toEqual([
      'Mall One',
    ]);
    expect((await app.buildings.searchBuildings('tower')).buildings.map((b) => b.name)).toEqual([
      'Harbour Tower',
    ]);
    expect((await app.buildings.searchBuildings('')).buildings).toHaveLength(3);
  });

  it('T-BLD-015: "Add <name>" is offered only when no building has exactly that name', async () => {
    await app.buildings.addBuilding('Mall One');
    expect((await app.buildings.searchBuildings('Mall')).addOffer).toBe('Mall');
    expect((await app.buildings.searchBuildings('  New   Place ')).addOffer).toBe('New Place');
    expect((await app.buildings.searchBuildings('mall  one')).addOffer).toBeNull();
    expect((await app.buildings.searchBuildings('   ')).addOffer).toBeNull();
  });
});

describe('zone rules in the building service', () => {
  let app: TestApp;
  let mallId: string;
  let harbourId: string;

  beforeEach(async () => {
    app = createFakeApp({ now: localDate(2026, 6, 15) });
    mallId = (await app.buildings.addBuilding('Mall One')).id;
    harbourId = (await app.buildings.addBuilding('Harbour Tower')).id;
  });

  it('T-ZONE-001: a zone is added with a new id and a normalised name', async () => {
    const zone = await app.buildings.addZone(mallId, '  Green   Zone ');
    expect(zone).toMatchObject({ name: 'Green Zone', buildingId: mallId });
    expect(zone.id).toMatch(/^id-/);
    expect((await app.buildings.getBuilding(mallId))?.zones.map((z) => z.name)).toEqual(['Green Zone']);
  });

  it('T-ZONE-002: adding the first zone leaves older records with no zone', async () => {
    await park(app, mallId);
    await app.buildings.addZone(mallId, 'Green Zone');
    const groups = await app.parking.listParkings();
    expect(groups[0]?.items[0]).toMatchObject({ zoneId: null, zoneName: null });
  });

  it('T-ZONE-003: an empty and a 31-character zone name are refused, 30 characters are accepted', async () => {
    for (const name of ['', '  ', 'Z'.repeat(ZONE_NAME_MAX + 1)]) {
      await expect(app.buildings.addZone(mallId, name)).rejects.toMatchObject({
        code: 'E_VALIDATION',
        field: 'name',
      });
    }
    await expect(app.buildings.addZone(mallId, 'Z'.repeat(ZONE_NAME_MAX))).resolves.toBeDefined();
  });

  it('T-ZONE-004: a duplicate zone name in one building is refused with E_DUPLICATE', async () => {
    await app.buildings.addZone(mallId, 'Green Zone');
    await expect(app.buildings.addZone(mallId, ' green   zone')).rejects.toMatchObject({
      code: 'E_DUPLICATE',
    });
  });

  it('T-ZONE-005: the same zone name in two buildings is accepted', async () => {
    await app.buildings.addZone(mallId, 'Green Zone');
    await expect(app.buildings.addZone(harbourId, 'Green Zone')).resolves.toBeDefined();
  });

  it('T-ZONE-007: after a zone rename an existing parking record shows the new zone name', async () => {
    const zone = await app.buildings.addZone(mallId, 'Green Zone');
    await park(app, mallId, zone.id);
    await app.buildings.renameZone(zone.id, 'Forest Zone');
    expect((await app.parking.listParkings())[0]?.items[0]?.zoneName).toBe('Forest Zone');
  });

  it('T-ZONE-008: a zone rename to a duplicate name is refused and the old name stays', async () => {
    const green = await app.buildings.addZone(mallId, 'Green Zone');
    await app.buildings.addZone(mallId, 'Red Zone');
    await expect(app.buildings.renameZone(green.id, 'red zone')).rejects.toMatchObject({
      code: 'E_DUPLICATE',
    });
    await expect(app.buildings.renameZone(green.id, '')).rejects.toMatchObject({
      code: 'E_VALIDATION',
    });
    const names = (await app.buildings.getBuilding(mallId))?.zones.map((z) => z.name).sort();
    expect(names).toEqual(['Green Zone', 'Red Zone']);
  });

  it('T-ZONE-009: an unused zone is deleted', async () => {
    const zone = await app.buildings.addZone(mallId, 'Green Zone');
    await app.buildings.deleteZone(zone.id);
    expect((await app.buildings.getBuilding(mallId))?.zones).toEqual([]);
  });

  it('T-ZONE-010: a zone used by a parking is refused with E_IN_USE', async () => {
    const zone = await app.buildings.addZone(mallId, 'Green Zone');
    await park(app, mallId, zone.id);
    await expect(app.buildings.deleteZone(zone.id)).rejects.toMatchObject({ code: 'E_IN_USE' });
    expect((await app.buildings.getBuilding(mallId))?.zones).toHaveLength(1);
  });

  it('T-ZONE-012: a building with zones refuses a parking with no zone', async () => {
    await app.buildings.addZone(mallId, 'Green Zone');
    await expect(park(app, mallId, null)).rejects.toMatchObject({
      code: 'E_VALIDATION',
      field: 'zone',
    });
    expect(await app.parking.listParkings()).toEqual([]);
  });

  it('T-ZONE-013: a building without zones accepts a parking with no zone', async () => {
    await expect(park(app, harbourId, null)).resolves.toBeUndefined();
    expect((await app.parking.listParkings())[0]?.items[0]?.zoneId).toBeNull();
  });

  it('T-ZONE-014: a zone from another building is refused', async () => {
    const other = await app.buildings.addZone(harbourId, 'Blue Zone');
    await app.buildings.addZone(mallId, 'Green Zone');
    await expect(park(app, mallId, other.id)).rejects.toMatchObject({
      code: 'E_VALIDATION',
      field: 'zone',
    });
    await expect(park(app, harbourId, other.id)).resolves.toBeUndefined();
  });
});

describe('Home rules in the building service', () => {
  let app: TestApp;

  beforeEach(() => {
    app = createFakeApp({ now: localDate(2026, 6, 15) });
  });

  it('T-HOME-001: setting a new Home clears the old one and keeps both buildings', async () => {
    const mall = await app.buildings.addBuilding('Mall One');
    const harbour = await app.buildings.addBuilding('Harbour Tower');
    await app.buildings.setHome(mall.id);
    await app.buildings.setHome(harbour.id);
    const all = await app.buildings.listBuildings();
    expect(all).toHaveLength(2);
    expect(all.filter((b) => b.isHome).map((b) => b.name)).toEqual(['Harbour Tower']);
  });

  it('T-HOME-004: removing Home leaves the building saved and no building is Home', async () => {
    const mall = await app.buildings.addBuilding('Mall One');
    await app.buildings.setHome(mall.id);
    await app.buildings.removeHome(mall.id);
    const all = await app.buildings.listBuildings();
    expect(all.map((b) => b.name)).toEqual(['Mall One']);
    expect(all.some((b) => b.isHome)).toBe(false);
  });
});

describe('add a building as Home', () => {
  it('T-HOME-008: adding as Home is one transaction, so a failure leaves no new building and the old Home', async () => {
    const dbs = await openTestDatabases();
    try {
      const app = createSqliteApp(dbs);
      const mall = await app.buildings.addBuilding('Mall One');
      await app.buildings.setHome(mall.id);

      const added = await app.buildings.addBuildingAsHome('Harbour Tower');
      expect(added).toMatchObject({ name: 'Harbour Tower', isHome: true });
      expect((await app.buildings.getBuilding(mall.id))?.isHome).toBe(false);

      const failing = createSqliteApp({ write: failingAfter(dbs.write, 1), read: dbs.read }, { idPrefix: 'late' });
      await expect(failing.buildings.addBuildingAsHome('Quartz Plaza')).rejects.toThrow();
      expect((await app.buildings.listBuildings()).map((b) => b.name).sort()).toEqual([
        'Harbour Tower',
        'Mall One',
      ]);
      expect((await app.buildings.listBuildings()).filter((b) => b.isHome).map((b) => b.name)).toEqual([
        'Harbour Tower',
      ]);
    } finally {
      await dbs.cleanup();
    }
  });
});
