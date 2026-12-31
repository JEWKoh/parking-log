import { buildLevelOptions } from '@/features/parking';

const FIXED_LABELS = [
  'Open air',
  'B1',
  'B2',
  'B2M',
  'B3',
  'B4',
  'B5',
  ...Array.from({ length: 21 }, (_, i) => String(i + 1)),
  'Other',
];

describe('level options', () => {
  it('T-LEVEL-001: recent levels come first, most recent first, at most 5, without repeats', () => {
    const options = buildLevelOptions(['B2', '3A', 'B2', 'OPEN_AIR', '7', '12', '14', '15']);
    const recent = options.filter((o) => o.group === 'recent');
    expect(recent.map((o) => o.value)).toEqual(['B2', '3A', 'OPEN_AIR', '7', '12']);
    expect(recent.map((o) => o.label)).toEqual(['B2', '3A', 'Open air', '7', '12']);
    expect(options.slice(0, 5).every((o) => o.group === 'recent')).toBe(true);
  });

  it('T-LEVEL-002: after the recent levels the order is Open air, B1 to B5, 1 to 21, Other', () => {
    const none = buildLevelOptions([]);
    expect(none.map((o) => o.label)).toEqual(FIXED_LABELS);
    expect(none.map((o) => o.group)[0]).toBe('open-air');
    expect(none.find((o) => o.label === 'Open air')?.value).toBe('OPEN_AIR');
    expect(none.find((o) => o.label === 'B2M')?.group).toBe('basement');
    expect(none.find((o) => o.label === '21')?.group).toBe('floor');
    expect(none.at(-1)).toMatchObject({ label: 'Other', group: 'other', value: '' });

    const withRecent = buildLevelOptions(['B2']);
    expect(withRecent.map((o) => o.label)).toEqual(['B2', ...FIXED_LABELS]);
  });
});
