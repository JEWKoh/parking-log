/** A zone and a level text are one key: 3A and 3B differ, and the same level in two zones differs. */
export interface LevelKey {
  zoneId: string | null;
  level: string;
}

export interface Visit extends LevelKey {
  parkedOn: string;
}

export interface LevelScore extends LevelKey {
  score: number;
  lastOn: string;
}

export type Trend = 'up' | 'down' | 'same';

export interface LevelLine extends LevelScore {
  /** 1 to 5. */
  dots: number;
  /** Null when the level was not used in either 28-day period. */
  trend: Trend | null;
}

export interface RangeVisit {
  buildingId: string;
  buildingName: string;
  isHome: boolean;
  parkedOn: string;
}

export interface WeekBar {
  start: string;
  end: string;
  count: number;
}

export interface BuildingCount {
  buildingId: string;
  name: string;
  isHome: boolean;
  count: number;
}

export interface RangeSummary {
  total: number;
  buildingCount: number;
  weeks: WeekBar[];
  topBuildings: BuildingCount[];
}

/** One saved parking as the trends see it. No lot number and no photo. */
export interface VisitRecord extends RangeVisit {
  id: string;
  zoneId: string | null;
  zoneName: string | null;
  level: string;
  createdAt: string;
}

/** The stored memory of one level at one building. */
export interface MemoryRecord {
  buildingId: string;
  buildingName: string;
  isHome: boolean;
  zoneId: string | null;
  zoneName: string | null;
  level: string;
  score: number;
  lastOn: string;
}

/** Read-only: trends can list records and cannot change them. Oldest first, by date then time added. */
export interface ParkingReader {
  listVisits(): Promise<VisitRecord[]>;
}

export interface MemoryReader {
  listMemory(): Promise<MemoryRecord[]>;
}

export interface TrendsOverview extends RangeSummary {
  days: number;
  from: string;
  to: string;
}

export interface UsualLevel extends LevelLine {
  zoneName: string | null;
}

export interface BuildingCard {
  buildingId: string;
  name: string;
  isHome: boolean;
  lastUsedOn: string;
  levels: UsualLevel[];
}

export interface LevelChip {
  zoneId: string | null;
  zoneName: string | null;
  level: string;
}

export interface TrendsService {
  /** `days` must be an entry of RANGE_DAYS, else E_VALIDATION. */
  overview(days: number): Promise<TrendsOverview>;
  /** Home first, then the most recently used. Buildings with a visit or a memory only. */
  usualLevels(): Promise<BuildingCard[]>;
  /** The top levels of one building, [] when it has none. */
  chips(buildingId: string): Promise<LevelChip[]>;
}
