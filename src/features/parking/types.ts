import type { BuildingReader } from '@/features/buildings/types';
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

/** A parking joined with the current building and zone names. */
export interface ParkingListItem extends Parking {
  buildingName: string;
  zoneName: string | null;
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
  insert(parking: Parking): Promise<void>;
  update(parking: Parking): Promise<void>;
  get(id: string): Promise<Parking | null>;
  delete(id: string): Promise<void>;
  /** Parked date newest first, then created time newest first. */
  list(): Promise<ParkingListItem[]>;
  /** Distinct levels used at the building, most recent first. */
  recentLevels(buildingId: string, limit: number): Promise<string[]>;
}

export interface ParkingService {
  /** Today's local date from the injected clock. */
  defaultDate(): string;
  createParking(input: ParkingInput): Promise<Parking>;
  updateParking(id: string, input: ParkingInput): Promise<Parking>;
  deleteParking(id: string): Promise<void>;
  getParking(id: string): Promise<Parking | null>;
  listParkings(): Promise<ParkingMonthGroup[]>;
  levelOptions(buildingId: string): Promise<LevelOption[]>;
}

export interface ParkingServiceDeps {
  repository: ParkingRepository;
  buildings: BuildingReader;
  clock: Clock;
  newId: IdGenerator;
}
