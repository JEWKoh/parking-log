import { RANGE_DAYS, TOP_LEVELS } from '@/shared/constants';
import { addDays, toLocalDate } from '@/shared/date';
import { AppError } from '@/shared/errors';
import type { Clock } from '@/shared/types';

import { summarize, usualLevels } from './rules';
import type {
  BuildingCard,
  LevelChip,
  LevelScore,
  MemoryReader,
  ParkingReader,
  TrendsService,
  Visit,
} from './types';

export interface TrendsDependencies {
  parkings: ParkingReader;
  memory: MemoryReader;
  clock: Clock;
}

interface BuildingFacts {
  name: string;
  isHome: boolean;
  lastUsedOn: string;
  zoneNames: Map<string, string>;
  memory: LevelScore[];
  visits: Visit[];
}

export function createTrendsService({ parkings, memory, clock }: TrendsDependencies): TrendsService {
  const today = (): string => toLocalDate(clock.now());

  /** One card per building that has a visit or a memory. Stored memory is the start, the records are applied to it, nothing is saved. */
  async function cards(): Promise<BuildingCard[]> {
    const [visits, stored] = await Promise.all([parkings.listVisits(), memory.listMemory()]);
    const facts = new Map<string, BuildingFacts>();
    const factsOf = (id: string, name: string, isHome: boolean): BuildingFacts => {
      let entry = facts.get(id);
      if (!entry) {
        entry = { name, isHome, lastUsedOn: '', zoneNames: new Map(), memory: [], visits: [] };
        facts.set(id, entry);
      }
      return entry;
    };
    for (const row of stored) {
      const entry = factsOf(row.buildingId, row.buildingName, row.isHome);
      entry.memory.push({ zoneId: row.zoneId, level: row.level, score: row.score, lastOn: row.lastOn });
      if (row.zoneId !== null && row.zoneName !== null) entry.zoneNames.set(row.zoneId, row.zoneName);
      if (row.lastOn > entry.lastUsedOn) entry.lastUsedOn = row.lastOn;
    }
    for (const row of visits) {
      const entry = factsOf(row.buildingId, row.buildingName, row.isHome);
      entry.visits.push({ zoneId: row.zoneId, level: row.level, parkedOn: row.parkedOn });
      if (row.zoneId !== null && row.zoneName !== null) entry.zoneNames.set(row.zoneId, row.zoneName);
      if (row.parkedOn > entry.lastUsedOn) entry.lastUsedOn = row.parkedOn;
    }
    const now = today();
    const result: BuildingCard[] = [...facts.entries()].map(([buildingId, entry]) => ({
      buildingId,
      name: entry.name,
      isHome: entry.isHome,
      lastUsedOn: entry.lastUsedOn,
      levels: usualLevels(entry.memory, entry.visits, now, TOP_LEVELS).map((line) => ({
        ...line,
        zoneName: line.zoneId === null ? null : (entry.zoneNames.get(line.zoneId) ?? null),
      })),
    }));
    return result
      .filter((card) => card.levels.length > 0)
      .sort(
        (a, b) =>
          Number(b.isHome) - Number(a.isHome) ||
          (a.lastUsedOn < b.lastUsedOn ? 1 : a.lastUsedOn > b.lastUsedOn ? -1 : 0) ||
          (a.name.toLowerCase() < b.name.toLowerCase() ? -1 : a.name.toLowerCase() > b.name.toLowerCase() ? 1 : 0),
      );
  }

  return {
    async overview(days) {
      if (!RANGE_DAYS.includes(days)) throw new AppError('E_VALIDATION');
      const to = today();
      const visits = await parkings.listVisits();
      return { days, from: addDays(to, -(days - 1)), to, ...summarize(visits, to, days) };
    },

    usualLevels: cards,

    async chips(buildingId) {
      const card = (await cards()).find((candidate) => candidate.buildingId === buildingId);
      return (card?.levels ?? []).map((line): LevelChip => ({ zoneId: line.zoneId, zoneName: line.zoneName, level: line.level }));
    },
  };
}
