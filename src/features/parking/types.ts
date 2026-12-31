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
