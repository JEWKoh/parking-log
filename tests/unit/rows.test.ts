import { parseBuildingRow } from '@/features/buildings/rows';
import { parseParkingRow } from '@/features/parking/rows';

const goodParking = {
  id: 'p-1',
  building_id: 'b-1',
  zone_id: null,
  level: 'B2',
  lot_number: 'A-12',
  parked_on: '2026-06-10',
  created_at: '2026-06-10T08:00:00.000Z',
};

describe('row parsers', () => {
  it('T-DB-011: a row with a wrong type or length is rejected by the row parser', () => {
    expect(parseParkingRow(goodParking)).toEqual({
      id: 'p-1',
      buildingId: 'b-1',
      zoneId: null,
      level: 'B2',
      lotNumber: 'A-12',
      parkedOn: '2026-06-10',
      createdAt: '2026-06-10T08:00:00.000Z',
    });

    const bad: unknown[] = [
      null,
      'text',
      { ...goodParking, level: 7 },
      { ...goodParking, lot_number: 'L'.repeat(21) },
      { ...goodParking, lot_number: '' },
      { ...goodParking, parked_on: '2026/06/10' },
      { ...goodParking, zone_id: 5 },
      { ...goodParking, id: undefined },
    ];
    for (const row of bad) expect(() => parseParkingRow(row)).toThrow();

    expect(parseBuildingRow({ id: 'b-1', name: 'Mall One', is_home: 1, created_at: 'x' })).toMatchObject({
      isHome: true,
    });
    expect(() => parseBuildingRow({ id: 'b-1', name: 'Mall One', is_home: 2, created_at: 'x' })).toThrow();
    expect(() => parseBuildingRow({ id: 'b-1', name: 'N'.repeat(81), is_home: 0, created_at: 'x' })).toThrow();
    expect(() => parseBuildingRow({ id: 'b-1', name: 5, is_home: 0, created_at: 'x' })).toThrow();
  });
});
