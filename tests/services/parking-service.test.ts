import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { formatLevel } from '@/features/parking';
import { LEVEL_MAX, LOT_MAX, RECORD_DAYS } from '@/shared/constants';
import { addDays, toLocalDate } from '@/shared/date';

import { createFakeApp, localDate, type TestApp } from '../helpers/app';

const TODAY = '2026-06-15';

describe('parking service', () => {
  let app: TestApp;
  let mallId: string;

  function input(overrides: Partial<{ buildingId: string | null; zoneId: string | null; level: string; lotNumber: string; parkedOn: string }> = {}) {
    return { buildingId: mallId, zoneId: null, level: 'B2', lotNumber: 'A-12', parkedOn: TODAY, ...overrides };
  }

  beforeEach(async () => {
    app = createFakeApp({ now: localDate(2026, 6, 15) });
    mallId = (await app.buildings.addBuilding('Mall One')).id;
  });

  it('T-PARK-001: a valid parking is stored with building, zone, level, lot, date, id and created time', async () => {
    const zone = await app.buildings.addZone(mallId, 'Green Zone');
    const saved = await app.parking.createParking(input({ zoneId: zone.id, lotNumber: '145' }));
    expect(saved).toEqual({
      id: expect.stringMatching(/^id-/),
      buildingId: mallId,
      zoneId: zone.id,
      level: 'B2',
      lotNumber: '145',
      parkedOn: TODAY,
      createdAt: app.clock.now().toISOString(),
    });
    expect(await app.parking.getParking(saved.id)).toEqual(saved);
  });

  it('T-PARK-003: an edit keeps the id and changes the values', async () => {
    const saved = await app.parking.createParking(input());
    app.clock.advanceMinutes(10);
    const changed = await app.parking.updateParking(saved.id, input({ level: '3A', lotNumber: 'C-7' }));
    expect(changed).toMatchObject({ id: saved.id, level: '3A', lotNumber: 'C-7', createdAt: saved.createdAt });
    expect(await app.parking.getParking(saved.id)).toEqual(changed);
  });

  it('T-PARK-004: editing a missing parking returns E_NOT_FOUND', async () => {
    await expect(app.parking.updateParking('missing', input())).rejects.toMatchObject({
      code: 'E_NOT_FOUND',
    });
  });

  it('T-PARK-005: a confirmed delete removes the parking', async () => {
    const saved = await app.parking.createParking(input());
    await app.parking.deleteParking(saved.id);
    expect(await app.parking.getParking(saved.id)).toBeNull();
    expect(await app.parking.listParkings()).toEqual([]);
  });

  it('T-PARK-007: a parking with no building is refused with E_VALIDATION', async () => {
    await expect(app.parking.createParking(input({ buildingId: null }))).rejects.toMatchObject({
      code: 'E_VALIDATION',
      field: 'building',
    });
  });

  it('T-PARK-008: a parking for an unknown building is refused with E_NOT_FOUND', async () => {
    await expect(app.parking.createParking(input({ buildingId: 'missing' }))).rejects.toMatchObject({
      code: 'E_NOT_FOUND',
    });
  });

  it('T-PARK-021: field shape checks run before the zone rules, so a long lot is reported before a missing zone', async () => {
    const zoned = await app.buildings.addBuilding('Harbour Tower');
    await app.buildings.addZone(zoned.id, 'Green Zone');
    await expect(
      app.parking.createParking(input({ buildingId: zoned.id, zoneId: null, lotNumber: 'L'.repeat(LOT_MAX + 5) })),
    ).rejects.toMatchObject({ code: 'E_VALIDATION', field: 'lot' });
    await expect(
      app.parking.createParking(input({ buildingId: zoned.id, zoneId: null, level: '' })),
    ).rejects.toMatchObject({ code: 'E_VALIDATION', field: 'level' });
    await expect(
      app.parking.createParking(input({ buildingId: zoned.id, zoneId: null })),
    ).rejects.toMatchObject({ code: 'E_VALIDATION', field: 'zone' });
  });

  it('T-PARK-022: a parking with several problems is refused with every problem listed, first problem first', async () => {
    await expect(
      app.parking.createParking(input({ buildingId: null, level: '', lotNumber: '' })),
    ).rejects.toMatchObject({
      code: 'E_VALIDATION',
      field: 'building',
      message: 'Choose a building',
      problems: [
        { field: 'building', message: 'Choose a building' },
        { field: 'level', message: 'Choose a level' },
        { field: 'lot', message: 'Enter the lot number' },
      ],
    });

    const zoned = await app.buildings.addBuilding('Harbour Tower');
    await app.buildings.addZone(zoned.id, 'Green Zone');
    await expect(
      app.parking.createParking(input({ buildingId: zoned.id, lotNumber: '', parkedOn: '2026-06-16' })),
    ).rejects.toMatchObject({
      field: 'lot',
      problems: [
        { field: 'lot', message: 'Enter the lot number' },
        { field: 'zone', message: 'Choose a zone' },
        { field: 'date', message: 'The date cannot be in the future' },
      ],
    });
    expect(await app.parking.listParkings()).toEqual([]);
  });

  it('T-PARK-010: "A-12" and "007" are stored unchanged and surrounding spaces are trimmed', async () => {
    const a = await app.parking.createParking(input({ lotNumber: '  A-12 ' }));
    const b = await app.parking.createParking(input({ lotNumber: '007' }));
    expect(a.lotNumber).toBe('A-12');
    expect(b.lotNumber).toBe('007');
  });

  it('T-PARK-011: an empty lot and a 21-character lot are refused, 20 characters are accepted', async () => {
    await expect(app.parking.createParking(input({ lotNumber: '   ' }))).rejects.toMatchObject({
      code: 'E_VALIDATION',
      field: 'lot',
      message: 'Enter the lot number',
    });
    await expect(
      app.parking.createParking(input({ lotNumber: 'L'.repeat(LOT_MAX + 1) })),
    ).rejects.toMatchObject({ code: 'E_VALIDATION', field: 'lot' });
    await expect(
      app.parking.createParking(input({ lotNumber: 'L'.repeat(LOT_MAX) })),
    ).resolves.toBeDefined();
  });

  it('T-PARK-015: parkings are grouped by month, newest month first, newest day then newest added first', async () => {
    const a = await app.parking.createParking(input({ parkedOn: '2026-05-20', lotNumber: 'M1' }));
    const b = await app.parking.createParking(input({ parkedOn: '2026-06-01', lotNumber: 'J1' }));
    app.clock.advanceMinutes(5);
    const c = await app.parking.createParking(input({ parkedOn: '2026-06-15', lotNumber: 'J2' }));
    app.clock.advanceMinutes(5);
    const d = await app.parking.createParking(input({ parkedOn: '2026-06-15', lotNumber: 'J3' }));

    const groups = await app.parking.listParkings();
    expect(groups.map((g) => g.month)).toEqual(['2026-06', '2026-05']);
    expect(groups[0]?.items.map((p) => p.id)).toEqual([d.id, c.id, b.id]);
    expect(groups[1]?.items.map((p) => p.id)).toEqual([a.id]);
  });
});

describe('level rules in the parking service', () => {
  let app: TestApp;
  let mallId: string;

  beforeEach(async () => {
    app = createFakeApp({ now: localDate(2026, 6, 15) });
    mallId = (await app.buildings.addBuilding('Mall One')).id;
  });

  const make = (level: string) => ({
    buildingId: mallId,
    zoneId: null,
    level,
    lotNumber: 'A-12',
    parkedOn: TODAY,
  });

  it('T-LEVEL-004: Open air is stored as OPEN_AIR and displayed as "Open air"', async () => {
    const saved = await app.parking.createParking(make('OPEN_AIR'));
    expect(saved.level).toBe('OPEN_AIR');
    expect(formatLevel(saved.level)).toBe('Open air');
    expect(formatLevel('B2')).toBe('B2');
  });

  it('T-LEVEL-005: levels 3, 3A and 3B are saved as three different values', async () => {
    const saved = [
      await app.parking.createParking(make('3')),
      await app.parking.createParking(make('3A')),
      await app.parking.createParking(make('3B')),
    ];
    expect(saved.map((p) => p.level)).toEqual(['3', '3A', '3B']);
  });

  it('T-LEVEL-012: levels are saved in capitals with repeated spaces reduced to one, on create and on edit', async () => {
    const saved = [
      await app.parking.createParking(make('3a')),
      await app.parking.createParking(make(' 3A ')),
      await app.parking.createParking(make('3A')),
      await app.parking.createParking(make('mezzanine  2')),
      await app.parking.createParking(make('b2')),
    ];
    expect(saved.map((p) => p.level)).toEqual(['3A', '3A', '3A', 'MEZZANINE 2', 'B2']);
    const edited = await app.parking.updateParking(saved[0]!.id, { ...make('p  1 \t north'), lotNumber: 'A-12' });
    expect(edited.level).toBe('P 1 NORTH');
    expect(await app.parking.levelOptions(mallId)).toEqual(
      expect.arrayContaining([expect.objectContaining({ value: '3A', group: 'recent' })]),
    );
    expect((await app.parking.levelOptions(mallId)).filter((o) => o.value === '3A')).toHaveLength(1);
  });

  it('T-LEVEL-013: the length limit applies after repeated spaces are reduced', async () => {
    const twenty = `${'a'.repeat(10)}   ${'b'.repeat(9)}`;
    expect(twenty.length).toBeGreaterThan(LEVEL_MAX);
    const saved = await app.parking.createParking(make(twenty));
    expect(saved.level).toBe(`${'A'.repeat(10)} ${'B'.repeat(9)}`);
    await expect(
      app.parking.createParking(make(`${'a'.repeat(11)}   ${'b'.repeat(9)}`)),
    ).rejects.toMatchObject({ code: 'E_VALIDATION', field: 'level' });
  });

  it('T-LEVEL-007: an Other level of 20 characters is accepted and 21 is refused', async () => {
    await expect(app.parking.createParking(make('Q'.repeat(LEVEL_MAX)))).resolves.toBeDefined();
    await expect(app.parking.createParking(make('Q'.repeat(LEVEL_MAX + 1)))).rejects.toMatchObject({
      code: 'E_VALIDATION',
      field: 'level',
    });
  });

  it('T-LEVEL-009: a parking with no level is refused', async () => {
    for (const level of ['', '   ']) {
      await expect(app.parking.createParking(make(level))).rejects.toMatchObject({
        code: 'E_VALIDATION',
        field: 'level',
      });
    }
  });

  it('T-LEVEL-001: the service puts levels used at this building first, most recent first', async () => {
    const other = (await app.buildings.addBuilding('Harbour Tower')).id;
    await app.parking.createParking(make('3'));
    app.clock.advanceMinutes(1);
    await app.parking.createParking(make('B2'));
    app.clock.advanceMinutes(1);
    await app.parking.createParking({ ...make('9'), buildingId: other });

    const options = await app.parking.levelOptions(mallId);
    expect(options.slice(0, 2).map((o) => [o.value, o.group])).toEqual([
      ['B2', 'recent'],
      ['3', 'recent'],
    ]);
  });
});

describe('date rules in the parking service', () => {
  let app: TestApp;
  let mallId: string;

  const make = (parkedOn: string, lotNumber = 'A-12') => ({
    buildingId: mallId,
    zoneId: null,
    level: 'B2',
    lotNumber,
    parkedOn,
  });

  beforeEach(async () => {
    app = createFakeApp({ now: localDate(2026, 6, 15) });
    mallId = (await app.buildings.addBuilding('Mall One')).id;
  });

  it('T-DATE-001: the default date is today\'s local date', () => {
    expect(app.parking.defaultDate()).toBe(TODAY);
  });

  it('T-DATE-002: at 00:30 local time in UTC+8 the date is the local day, not the UTC day', async () => {
    // The process runs in Asia/Singapore (tests/setup/timezone.cjs).
    const clock = createFakeApp({ now: new Date('2026-03-14T16:30:00.000Z') });
    expect(clock.parking.defaultDate()).toBe('2026-03-15');

    // A zone behind UTC needs its own process, because Jest cannot change the time zone of this one.
    const west = spawnSync(
      process.execPath,
      [
        '--experimental-strip-types',
        '--no-warnings',
        '--input-type=module',
        '-e',
        `import { toLocalDate } from ${JSON.stringify(pathToFileURL(join(__dirname, '../../src/shared/date.ts')).href)};
         console.log(toLocalDate(new Date('2026-03-15T06:30:00.000Z')));`,
      ],
      { encoding: 'utf8', env: { ...process.env, TZ: 'America/Los_Angeles' } },
    );
    expect({ status: west.status, stdout: west.stdout.trim() }).toEqual({ status: 0, stdout: '2026-03-14' });
    // And the service uses that same function for its default date.
    expect(createFakeApp({ now: new Date('2026-03-15T06:30:00.000Z') }).parking.defaultDate()).toBe(
      toLocalDate(new Date('2026-03-15T06:30:00.000Z')),
    );
  });

  it('T-DATE-003: tomorrow is refused and today is accepted', async () => {
    await expect(app.parking.createParking(make('2026-06-16'))).rejects.toMatchObject({
      code: 'E_VALIDATION',
      field: 'date',
    });
    await expect(app.parking.createParking(make(TODAY))).resolves.toBeDefined();
  });

  it('T-DATE-004: day 60 before today is accepted and day 61 is refused', async () => {
    await expect(
      app.parking.createParking(make(addDays(TODAY, -RECORD_DAYS))),
    ).resolves.toBeDefined();
    await expect(
      app.parking.createParking(make(addDays(TODAY, -(RECORD_DAYS + 1)))),
    ).rejects.toMatchObject({ code: 'E_VALIDATION', field: 'date' });
  });

  it('T-DATE-005: an edit that keeps an old date is accepted, a new old date is refused', async () => {
    const oldDate = addDays(TODAY, -RECORD_DAYS);
    const saved = await app.parking.createParking(make(oldDate));
    app.clock.set(localDate(2026, 7, 20));

    await expect(app.parking.updateParking(saved.id, make(oldDate, 'C-7'))).resolves.toMatchObject({
      lotNumber: 'C-7',
      parkedOn: oldDate,
    });
    await expect(
      app.parking.updateParking(saved.id, make(addDays(oldDate, 1), 'C-7')),
    ).rejects.toMatchObject({ code: 'E_VALIDATION', field: 'date' });
  });
});
