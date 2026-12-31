import type { Clock, IdGenerator } from '@/shared/types';

export interface Zone {
  id: string;
  buildingId: string;
  name: string;
  createdAt: string;
}

export interface Building {
  id: string;
  name: string;
  isHome: boolean;
  createdAt: string;
  /** created_at of the newest parking at this building, or null when never used. */
  lastUsedAt: string | null;
  zones: readonly Zone[];
}

export interface NewBuilding {
  id: string;
  name: string;
  createdAt: string;
}

export interface NewZone {
  id: string;
  buildingId: string;
  name: string;
  createdAt: string;
}

/** Throws AppError: E_DUPLICATE, E_IN_USE or E_NOT_FOUND. Names arrive already normalised. */
export interface BuildingRepository {
  listBuildings(): Promise<Building[]>;
  getBuilding(id: string): Promise<Building | null>;
  insertBuilding(building: NewBuilding): Promise<void>;
  /** Saves the building and makes it Home, clearing the old Home, in one transaction. */
  insertBuildingAsHome(building: NewBuilding): Promise<void>;
  renameBuilding(id: string, name: string): Promise<void>;
  deleteBuilding(id: string): Promise<void>;
  /** Clears the old Home and sets the new one in one transaction. */
  setHome(id: string): Promise<void>;
  clearHome(): Promise<void>;
  insertZone(zone: NewZone): Promise<void>;
  renameZone(id: string, name: string): Promise<void>;
  deleteZone(id: string): Promise<void>;
}

export type BuildingReader = Pick<BuildingRepository, 'getBuilding'>;

export interface BuildingSearchResult {
  /** Home first, then most recently used, then never-used newest first, filtered by the text. */
  buildings: Building[];
  /** The normalised name to offer as "Add <name>", or null. */
  addOffer: string | null;
}

export interface BuildingService {
  addBuilding(name: string): Promise<Building>;
  /** Saves a new building and makes it Home in one transaction. */
  addBuildingAsHome(name: string): Promise<Building>;
  renameBuilding(id: string, name: string): Promise<void>;
  deleteBuilding(id: string): Promise<void>;
  setHome(id: string): Promise<void>;
  removeHome(id: string): Promise<void>;
  addZone(buildingId: string, name: string): Promise<Zone>;
  renameZone(id: string, name: string): Promise<void>;
  deleteZone(id: string): Promise<void>;
  getBuilding(id: string): Promise<Building | null>;
  listBuildings(): Promise<Building[]>;
  searchBuildings(text: string): Promise<BuildingSearchResult>;
}

export interface BuildingServiceDeps {
  repository: BuildingRepository;
  clock: Clock;
  newId: IdGenerator;
}
