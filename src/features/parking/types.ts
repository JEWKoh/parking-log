import type { BuildingReader } from '@/features/buildings';
import type { PhotoChanges, PhotoRepository, PhotoRowInput, PhotoStore, RowChanges } from '@/features/photos';
import type { Clock, IdGenerator } from '@/shared/types';

export interface Parking {
  id: string;
  buildingId: string;
  zoneId: string | null;
  level: string;
  lotNumber: string;
  /** Local calendar date, YYYY-MM-DD. */
  parkedOn: string;
  createdAt: string;
}

export interface ParkingInput {
  buildingId: string | null;
  zoneId: string | null;
  level: string;
  lotNumber: string;
  parkedOn: string;
}

/** A parking joined with the current building and zone names, as the repository returns it. */
export interface ParkingListRow extends Parking {
  buildingName: string;
  zoneName: string | null;
}

/** A list row with its photo summary. */
export interface ParkingListItem extends ParkingListRow {
  photoCount: number;
  /** File name of the first photo, or null when the parking has none. */
  firstPhoto: string | null;
}

export interface ParkingMonthGroup {
  /** YYYY-MM */
  month: string;
  /** Newest date first, then newest added first. */
  items: readonly ParkingListItem[];
}

export type LevelGroup = 'recent' | 'open-air' | 'basement' | 'floor' | 'other';

export interface LevelOption {
  /** The stored value ("OPEN_AIR", "B2", "3"). Empty for "Other". */
  value: string;
  label: string;
  group: LevelGroup;
}

/** Throws AppError: E_NOT_FOUND, or any AppError when the database refuses the row. */
export interface ParkingRepository {
  /** Writes the parking and its photo rows in one transaction. */
  insert(parking: Parking, photos?: readonly PhotoRowInput[]): Promise<void>;
  /** Writes the parking and its photo changes in one transaction. Positions stay 1, 2, 3. */
  update(parking: Parking, changes?: RowChanges): Promise<void>;
  get(id: string): Promise<Parking | null>;
  delete(id: string): Promise<void>;
  /** Parked date newest first, then created time newest first. */
  list(): Promise<ParkingListRow[]>;
  /** Distinct levels used at the building, most recent first. */
  recentLevels(buildingId: string, limit: number): Promise<string[]>;
}

export interface ParkingService {
  /** Today's local date from the injected clock. */
  defaultDate(): string;
  /** Throws E_PHOTO_LIMIT when the photo changes leave more than 3 photos. */
  createParking(input: ParkingInput, photos?: PhotoChanges): Promise<Parking>;
  updateParking(id: string, input: ParkingInput, photos?: PhotoChanges): Promise<Parking>;
  deleteParking(id: string): Promise<void>;
  getParking(id: string): Promise<Parking | null>;
  listParkings(): Promise<ParkingMonthGroup[]>;
  levelOptions(buildingId: string): Promise<LevelOption[]>;
}

export interface ParkingServiceDeps {
  repository: ParkingRepository;
  buildings: BuildingReader;
  photos: PhotoRepository;
  photoStore: PhotoStore;
  clock: Clock;
  newId: IdGenerator;
}

/** A record that expires, as the scoring function sees it. */
export interface ExpiredVisit {
  zoneId: string | null;
  level: string;
  parkedOn: string;
}

/** One stored memory score of a building. */
export interface ScoreRow {
  zoneId: string | null;
  level: string;
  score: number;
  lastOn: string;
}

/** The scoring function. It arrives as a parameter, so the parking module does not import trends. */
export type ApplyVisit = (scores: readonly ScoreRow[], visit: ExpiredVisit) => ScoreRow[];

export interface ExpiredRecords {
  count: number;
  /** Photo file names of the removed records, in record order, then position order. */
  fileNames: string[];
}

export interface ExpiryRepository {
  /**
   * One transaction. A record expires when parked_on < cutoff, except the most recent parking.
   * Oldest first: the building's memory is read, `apply` runs, the memory is replaced and the record
   * deleted (its photo rows go with it). Any throw rolls everything back.
   */
  expire(cutoff: string, apply: ApplyVisit): Promise<ExpiredRecords>;
  /** Deletes all memory rows of every building whose newest last_on is before cutoff. Returns the rows deleted. */
  forgetMemoryBefore(cutoff: string): Promise<number>;
}

export interface ExpiryService {
  cleanUp(): Promise<{ expired: number; forgotten: number }>;
}

export interface ExpiryDependencies {
  repository: ExpiryRepository;
  photoStore: Pick<PhotoStore, 'remove'>;
  clock: Clock;
  apply: ApplyVisit;
}
