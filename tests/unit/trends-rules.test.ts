import {
  applyVisit,
  dotsOf,
  rankScores,
  summarize,
  trendOf,
  usualLevels,
  type LevelScore,
  type RangeVisit,
  type Visit,
} from '@/features/trends';
import {
  DECAY,
  FORGET_BELOW,
  MAX_SCORE,
  MEMORY_DAYS,
  RANGE_DAYS,
  RECORD_DAYS,
  TOP_BUILDINGS,
  TOP_LEVELS,
  TREND_DAYS,
} from '@/shared/constants';
import { formatShortDate } from '@/shared/date';

const TODAY = '2026-06-30';

function visit(level: string, parkedOn: string, zoneId: string | null = null): Visit {
  return { zoneId, level, parkedOn };
}

function score(level: string, value: number, lastOn = '2026-06-01', zoneId: string | null = null): LevelScore {
  return { zoneId, level, score: value, lastOn };
}

function apply(visits: readonly Visit[], start: readonly LevelScore[] = []): LevelScore[] {
  return visits.reduce<LevelScore[]>((scores, next) => applyVisit(scores, next), [...start]);
}

function scoreOf(scores: readonly LevelScore[], level: string, zoneId: string | null = null): number | undefined {
  return scores.find((s) => s.level === level && s.zoneId === zoneId)?.score;
}

function seen(buildingId: string, parkedOn: string, buildingName = buildingId, isHome = false): RangeVisit {
  return { buildingId, buildingName, isHome, parkedOn };
}

describe('scoring', () => {
  it('T-SCORE-001: the named constants have the values of the spec and RANGE_DAYS is one list', () => {
    expect({ DECAY, FORGET_BELOW, MAX_SCORE, TOP_LEVELS, TOP_BUILDINGS, TREND_DAYS, MEMORY_DAYS, RECORD_DAYS }).toEqual({
      DECAY: 0.8,
      FORGET_BELOW: 0.5,
      MAX_SCORE: 5,
      TOP_LEVELS: 3,
      TOP_BUILDINGS: 5,
      TREND_DAYS: 28,
      MEMORY_DAYS: 180,
      RECORD_DAYS: 60,
    });
    expect([...RANGE_DAYS]).toEqual([28, 56]);
  });

  it('T-SCORE-002: a visit multiplies every score by 0.8 and adds 1 to the level just used', () => {
    const first = applyVisit([], visit('B2', '2026-06-01'));
    expect(first).toEqual([{ zoneId: null, level: 'B2', score: 1, lastOn: '2026-06-01' }]);

    const second = applyVisit(first, visit('B1', '2026-06-02'));
    expect(scoreOf(second, 'B2')).toBeCloseTo(0.8, 10);
    expect(scoreOf(second, 'B1')).toBeCloseTo(1, 10);
    expect(second.find((s) => s.level === 'B2')?.lastOn).toBe('2026-06-01');
    expect(second.find((s) => s.level === 'B1')?.lastOn).toBe('2026-06-02');

    const third = applyVisit(second, visit('B2', '2026-06-03'));
    expect(scoreOf(third, 'B2')).toBeCloseTo(0.8 * 0.8 + 1, 10);
    expect(scoreOf(third, 'B1')).toBeCloseTo(0.8, 10);
  });

  it('T-SCORE-003: a score never passes 5, even from a stored value that is too high', () => {
    const many = apply(Array.from({ length: 60 }, (_, i) => visit('B2', `2026-05-${String((i % 28) + 1).padStart(2, '0')}`)));
    expect(scoreOf(many, 'B2')).toBeLessThanOrEqual(MAX_SCORE);
    expect(scoreOf(many, 'B2')).toBeGreaterThan(4.99);
    expect(scoreOf(applyVisit([score('B2', 5.5)], visit('B2', '2026-06-02')), 'B2')).toBe(MAX_SCORE);
  });

  it('T-SCORE-004: a level is kept at 0.512 and forgotten once its score falls below 0.5', () => {
    const start = applyVisit([], visit('A', '2026-06-01'));
    const after3 = apply([visit('B', '2026-06-02'), visit('B', '2026-06-03'), visit('B', '2026-06-04')], start);
    expect(scoreOf(after3, 'A')).toBeCloseTo(0.512, 10);
    const after4 = applyVisit(after3, visit('B', '2026-06-05'));
    expect(scoreOf(after4, 'A')).toBeUndefined();
    expect(after4.map((s) => s.level)).toEqual(['B']);
  });

  it('T-SCORE-005: applyVisit is pure: it does not change its input and returns a new list', () => {
    const input: LevelScore[] = [score('B2', 2)];
    const frozen = JSON.stringify(input);
    Object.freeze(input);
    Object.freeze(input[0]);
    const result = applyVisit(input, visit('B1', '2026-06-02'));
    expect(JSON.stringify(input)).toBe(frozen);
    expect(result).not.toBe(input);
  });

  it('T-SCORE-006: dots are the score rounded up, from 1 to 5', () => {
    expect([0.5, 1, 1.8, 2.44, 3.5, 4, 4.2, 5].map(dotsOf)).toEqual([1, 1, 2, 3, 4, 4, 5, 5]);
    expect(dotsOf(0.2)).toBe(1);
    expect(dotsOf(7)).toBe(5);
    // Floating point noise above a whole number does not add a dot.
    expect(dotsOf(3.0000000000000004)).toBe(3);
  });

  it('T-SCORE-007: levels are ordered by score and ties go to the most recent use', () => {
    const ranked = rankScores([score('A', 2, '2026-06-01'), score('B', 2, '2026-06-05'), score('C', 3, '2026-05-01')]);
    expect(ranked.map((s) => s.level)).toEqual(['C', 'B', 'A']);
  });

  it('T-SCORE-008: visits are applied in the order given, so the later visit of one day is the more recent', () => {
    const forward = usualLevels([], [visit('A', '2026-06-20'), visit('B', '2026-06-20')], TODAY);
    expect(forward.map((line) => line.level)).toEqual(['B', 'A']);
    const backward = usualLevels([], [visit('B', '2026-06-20'), visit('A', '2026-06-20')], TODAY);
    expect(backward.map((line) => line.level)).toEqual(['A', 'B']);
  });
});

describe('trend', () => {
  const key = { zoneId: null, level: 'X' };

  it('T-SCORE-009: the last 28 days end today, the 28 days before reach back to day 55', () => {
    // Today is 30 June: the last 28 days are 3 June to 30 June, the 28 days before are 6 May to 2 June.
    expect(trendOf([visit('X', '2026-06-03')], key, TODAY)).toBe('up');
    expect(trendOf([visit('X', '2026-06-02')], key, TODAY)).toBe('down');
    expect(trendOf([visit('X', '2026-05-06')], key, TODAY)).toBe('down');
    expect(trendOf([visit('X', '2026-05-05')], key, TODAY)).toBeNull();
  });

  it('T-SCORE-010: more visits is up, fewer is down, equal is same', () => {
    const before = visit('X', '2026-05-20');
    const recent = visit('X', '2026-06-20');
    expect(trendOf([before, recent, recent], key, TODAY)).toBe('up');
    expect(trendOf([before, before, recent], key, TODAY)).toBe('down');
    expect(trendOf([before, before, recent, recent], key, TODAY)).toBe('same');
  });

  it('T-SCORE-011: there is no trend when both periods are empty', () => {
    expect(trendOf([], key, TODAY)).toBeNull();
    const lines = usualLevels([score('X', 2, '2026-01-10')], [], TODAY);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ level: 'X', trend: null, dots: 2 });
  });
});

describe('what the cards show', () => {
  it('T-SCORE-012: one level used five times has score 3.36, 4 dots and trend up', () => {
    const visits = ['2026-06-10', '2026-06-12', '2026-06-15', '2026-06-18', '2026-06-20'].map((d) => visit('B2', d));
    const lines = usualLevels([], visits, TODAY);
    expect(lines).toHaveLength(1);
    expect(lines[0]!.score).toBeCloseTo(3.3616, 4);
    expect(lines[0]).toMatchObject({ level: 'B2', zoneId: null, dots: 4, trend: 'up' });
  });

  it('T-SCORE-013: two alternating levels end at 2.05 and 1.64 with the last one first', () => {
    const days = ['01', '02', '03', '04', '05', '06'].map((d) => `2026-06-${d}`);
    const visits = days.map((d, i) => visit(i % 2 === 0 ? 'A' : 'B', d));
    const lines = usualLevels([], visits, TODAY);
    expect(lines.map((line) => line.level)).toEqual(['B', 'A']);
    expect(lines[0]!.score).toBeCloseTo(2.0496, 4);
    expect(lines[1]!.score).toBeCloseTo(1.63968, 4);
    expect(lines.map((line) => line.dots)).toEqual([3, 2]);
    // 1 to 6 June with today on 30 June: A has 2 visits in the last 28 days (3 June on) and 1 before, B the same.
    expect(lines.map((line) => line.trend)).toEqual(['up', 'up']);
  });

  it('T-SCORE-014: with four or more levels only the top three show, and the weakest are forgotten', () => {
    const visits = ['L1', 'L2', 'L3', 'L4', 'L5'].map((level, i) => visit(level, `2026-06-0${i + 1}`));
    const top = usualLevels([], visits, TODAY);
    expect(top.map((line) => line.level)).toEqual(['L5', 'L4', 'L3']);
    expect(top.map((line) => line.dots)).toEqual([1, 1, 1]);
    const all = usualLevels([], visits, TODAY, 10);
    // L1 fell to 0.41 and is gone, L2 is at 0.512 and stays.
    expect(all.map((line) => line.level)).toEqual(['L5', 'L4', 'L3', 'L2']);
  });

  it('T-SCORE-015: after a change of habit the new level leads and the old one shows a falling trend', () => {
    const oldHabit = ['2026-04-20', '2026-04-25', '2026-05-01', '2026-05-05', '2026-05-08', '2026-05-12', '2026-05-16', '2026-05-20', '2026-05-24', '2026-05-28'];
    const newHabit = ['2026-06-05', '2026-06-08', '2026-06-12', '2026-06-16', '2026-06-20', '2026-06-28'];
    const visits = [...oldHabit.map((d) => visit('A', d)), ...newHabit.map((d) => visit('B', d))];
    const lines = usualLevels([], visits, TODAY);
    expect(lines.map((line) => line.level)).toEqual(['B', 'A']);
    expect(lines[0]!.score).toBeCloseTo(3.689, 3);
    expect(lines[1]!.score).toBeCloseTo(1.17, 2);
    expect(lines.map((line) => line.dots)).toEqual([4, 2]);
    expect(lines.map((line) => line.trend)).toEqual(['up', 'down']);
  });

  it('T-SCORE-016: a level that was used once and then passed over four times is not listed', () => {
    const visits = [visit('A', '2026-06-01'), ...['02', '03', '04', '05'].map((d) => visit('B', `2026-06-${d}`))];
    expect(usualLevels([], visits, TODAY, 10).map((line) => line.level)).toEqual(['B']);
  });

  it('T-SCORE-017: the same level in two zones, and with no zone, are three different lines', () => {
    const visits = [visit('B2', '2026-06-10', 'z-1'), visit('B2', '2026-06-11', 'z-2'), visit('B2', '2026-06-12', null)];
    const lines = usualLevels([], visits, TODAY);
    expect(lines).toHaveLength(3);
    expect(lines.map((line) => line.zoneId)).toEqual([null, 'z-2', 'z-1']);
    expect(new Set(lines.map((line) => line.score)).size).toBe(3);
  });

  it('T-SCORE-018: levels 3A and 3B are different lines', () => {
    const lines = usualLevels([], [visit('3A', '2026-06-10'), visit('3B', '2026-06-11'), visit('3A', '2026-06-12')], TODAY);
    expect(lines.map((line) => line.level)).toEqual(['3A', '3B']);
  });

  it('T-SCORE-019: the stored memory is the start and the remaining records are applied to it', () => {
    const memory = [score('B2', 2, '2026-02-01'), score('B3', 1, '2026-02-02')];
    const lines = usualLevels(memory, [visit('B2', '2026-06-10')], TODAY, 10);
    expect(lines.map((line) => line.level)).toEqual(['B2', 'B3']);
    expect(lines[0]!.score).toBeCloseTo(2 * 0.8 + 1, 10);
    expect(lines[1]!.score).toBeCloseTo(0.8, 10);
    // The memory input is untouched, so nothing is saved by showing a card.
    expect(memory[0]!.score).toBe(2);
  });
});

describe('ranges, bars and buildings', () => {
  it('T-TREND-003: the ranges are one list and give 4 and 8 bars', () => {
    expect(RANGE_DAYS.map((days) => summarize([], TODAY, days).weeks.length)).toEqual([4, 8]);
  });

  it('T-TREND-004: the 4-week range holds 3 June to 30 June and nothing before or after', () => {
    const visits = [seen('b1', '2026-06-02'), seen('b1', '2026-06-03'), seen('b1', '2026-06-30'), seen('b1', '2026-07-01')];
    expect(summarize(visits, TODAY, 28).total).toBe(2);
  });

  it('T-TREND-005: the 8-week range holds 6 May to 30 June and nothing before', () => {
    const visits = [seen('b1', '2026-05-05'), seen('b1', '2026-05-06'), seen('b1', '2026-06-03')];
    expect(summarize(visits, TODAY, 56).total).toBe(2);
    expect(summarize(visits, TODAY, 28).total).toBe(1);
  });

  it('T-TREND-006: the figures are the total and the number of different buildings', () => {
    const visits = [seen('b1', '2026-06-10'), seen('b1', '2026-06-11'), seen('b1', '2026-06-12'), seen('b2', '2026-06-12')];
    const result = summarize(visits, TODAY, 28);
    expect(result).toMatchObject({ total: 4, buildingCount: 2 });
    expect(summarize([], TODAY, 28)).toMatchObject({ total: 0, buildingCount: 0, topBuildings: [] });
  });

  it('T-TREND-008: bars are 7-day blocks, the last one ends today, and each visit lands in one block', () => {
    const visits = [seen('b1', '2026-06-03'), seen('b1', '2026-06-09'), seen('b1', '2026-06-10'), seen('b1', '2026-06-30')];
    const four = summarize(visits, TODAY, 28).weeks;
    expect(four.map((w) => [w.start, w.end, w.count])).toEqual([
      ['2026-06-03', '2026-06-09', 2],
      ['2026-06-10', '2026-06-16', 1],
      ['2026-06-17', '2026-06-23', 0],
      ['2026-06-24', '2026-06-30', 1],
    ]);
    const eight = summarize(visits, TODAY, 56).weeks;
    expect(eight).toHaveLength(8);
    expect(eight[0]!.start).toBe('2026-05-06');
    expect(eight.at(-1)!.end).toBe(TODAY);
  });

  it('T-TREND-009: empty weeks stay in the chart with the count 0', () => {
    const weeks = summarize([seen('b1', '2026-06-29')], TODAY, 56).weeks;
    expect(weeks.map((w) => w.count)).toEqual([0, 0, 0, 0, 0, 0, 0, 1]);
  });

  it('T-TREND-010: a range that crosses the year end keeps its blocks', () => {
    const today = '2027-01-10';
    const visits = [seen('b1', '2026-12-13'), seen('b1', '2026-12-31'), seen('b1', '2027-01-01'), seen('b1', '2027-01-10')];
    const result = summarize(visits, today, 28);
    expect(result.weeks.map((w) => [w.start, w.end, w.count])).toEqual([
      ['2026-12-14', '2026-12-20', 0],
      ['2026-12-21', '2026-12-27', 0],
      ['2026-12-28', '2027-01-03', 2],
      ['2027-01-04', '2027-01-10', 1],
    ]);
    expect(result.total).toBe(3);
  });

  it('T-TREND-011: the block start date reads like "18 May" under the bar', () => {
    expect(formatShortDate('2026-05-18')).toBe('18 May');
    expect(formatShortDate('2027-01-04')).toBe('4 Jan');
  });

  it('T-TREND-012: most used buildings lists at most 5, the busiest first, with counts', () => {
    const visits: RangeVisit[] = [];
    for (let n = 1; n <= 7; n += 1) {
      for (let i = 0; i < 8 - n; i += 1) visits.push(seen(`b${n}`, '2026-06-20', `Building ${n}`));
    }
    const top = summarize(visits, TODAY, 28).topBuildings;
    expect(top).toHaveLength(5);
    expect(top.map((row) => [row.name, row.count])).toEqual([
      ['Building 1', 7],
      ['Building 2', 6],
      ['Building 3', 5],
      ['Building 4', 4],
      ['Building 5', 3],
    ]);
  });

  it('T-TREND-013: buildings with the same count are listed alphabetically', () => {
    const visits = [seen('b1', '2026-06-20', 'cherry Tower'), seen('b2', '2026-06-20', 'Apple Mall'), seen('b3', '2026-06-20', 'banana Plaza')];
    expect(summarize(visits, TODAY, 28).topBuildings.map((row) => row.name)).toEqual(['Apple Mall', 'banana Plaza', 'cherry Tower']);
  });

  it('T-TREND-014: buildings are counted by id, and a row carries the Home mark', () => {
    const visits = [seen('b1', '2026-06-20', 'Mall One', true), seen('b1', '2026-06-21', 'Mall One', true), seen('b2', '2026-06-21', 'Harbour')];
    const [first, second] = summarize(visits, TODAY, 28).topBuildings;
    expect(first).toEqual({ buildingId: 'b1', name: 'Mall One', isHome: true, count: 2 });
    expect(second).toEqual({ buildingId: 'b2', name: 'Harbour', isHome: false, count: 1 });
  });
});
