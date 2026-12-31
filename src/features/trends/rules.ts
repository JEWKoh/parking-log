import { DECAY, FORGET_BELOW, MAX_SCORE, TOP_BUILDINGS, TOP_LEVELS, TREND_DAYS } from '@/shared/constants';
import { addDays } from '@/shared/date';

import type { BuildingCount, LevelKey, LevelLine, LevelScore, RangeSummary, RangeVisit, Trend, Visit, WeekBar } from './types';

const DAYS_PER_WEEK = 7;
const NOISE = 1e-9;

function sameKey(a: LevelKey, b: LevelKey): boolean {
  return a.zoneId === b.zoneId && a.level === b.level;
}

/**
 * One visit: every score is multiplied by DECAY, the level used gets 1 more (never above MAX_SCORE)
 * and moves to the front, scores below FORGET_BELOW are dropped. The input is not changed.
 */
export function applyVisit(scores: readonly LevelScore[], visit: Visit): LevelScore[] {
  const used = scores.find((entry) => sameKey(entry, visit));
  const others = scores
    .filter((entry) => entry !== used)
    .map((entry): LevelScore => ({ ...entry, score: entry.score * DECAY }))
    .filter((entry) => entry.score >= FORGET_BELOW);
  const raised: LevelScore = {
    zoneId: visit.zoneId,
    level: visit.level,
    score: Math.min((used ? used.score * DECAY : 0) + 1, MAX_SCORE),
    lastOn: visit.parkedOn,
  };
  return [raised, ...others];
}

/** The score rounded up, from 1 to 5 dots. */
export function dotsOf(score: number): number {
  return Math.min(MAX_SCORE, Math.max(1, Math.ceil(score - NOISE)));
}

/** Highest score first, ties to the most recent use. The sort is stable. */
export function rankScores<T extends LevelScore>(scores: readonly T[]): T[] {
  return [...scores].sort((a, b) => b.score - a.score || (a.lastOn < b.lastOn ? 1 : a.lastOn > b.lastOn ? -1 : 0));
}

function countBetween(visits: readonly Visit[], key: LevelKey, from: string, to: string): number {
  return visits.filter((visit) => sameKey(visit, key) && visit.parkedOn >= from && visit.parkedOn <= to).length;
}

/** Visits in the last TREND_DAYS days (ending today) against the TREND_DAYS days before. Null when both are 0. */
export function trendOf(visits: readonly Visit[], key: LevelKey, today: string): Trend | null {
  const lastFrom = addDays(today, -(TREND_DAYS - 1));
  const last = countBetween(visits, key, lastFrom, today);
  const before = countBetween(visits, key, addDays(lastFrom, -TREND_DAYS), addDays(lastFrom, -1));
  if (last === 0 && before === 0) return null;
  return last > before ? 'up' : last < before ? 'down' : 'same';
}

/** Starts from the stored memory, applies the visits in the order given (oldest first), ranks and takes the top. */
export function usualLevels(
  memory: readonly LevelScore[],
  visits: readonly Visit[],
  today: string,
  limit: number = TOP_LEVELS,
): LevelLine[] {
  const scores = visits.reduce<LevelScore[]>((current, visit) => applyVisit(current, visit), [...memory]);
  return rankScores(scores)
    .slice(0, limit)
    .map((entry) => ({ ...entry, dots: dotsOf(entry.score), trend: trendOf(visits, entry, today) }));
}

function byNameThenId(a: BuildingCount, b: BuildingCount): number {
  const left = a.name.toLowerCase();
  const right = b.name.toLowerCase();
  return left < right ? -1 : left > right ? 1 : 0;
}

/** The figures, the week bars and the most used buildings of the `days` days that end today. */
export function summarize(visits: readonly RangeVisit[], today: string, days: number): RangeSummary {
  const from = addDays(today, -(days - 1));
  const inRange = visits.filter((visit) => visit.parkedOn >= from && visit.parkedOn <= today);
  const weeks: WeekBar[] = Array.from({ length: Math.floor(days / DAYS_PER_WEEK) }, (_, index) => {
    const start = addDays(from, index * DAYS_PER_WEEK);
    const end = addDays(start, DAYS_PER_WEEK - 1);
    return { start, end, count: inRange.filter((visit) => visit.parkedOn >= start && visit.parkedOn <= end).length };
  });
  const counts = new Map<string, BuildingCount>();
  for (const visit of inRange) {
    const entry = counts.get(visit.buildingId);
    if (entry) entry.count += 1;
    else counts.set(visit.buildingId, { buildingId: visit.buildingId, name: visit.buildingName, isHome: visit.isHome, count: 1 });
  }
  const topBuildings = [...counts.values()].sort((a, b) => b.count - a.count || byNameThenId(a, b)).slice(0, TOP_BUILDINGS);
  return { total: inRange.length, buildingCount: counts.size, weeks, topBuildings };
}
