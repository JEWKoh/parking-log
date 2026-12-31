export interface BuildingRecord {
  id: string;
  name: string;
  isHome: boolean;
  createdAt: string;
}

export interface ZoneRecord {
  id: string;
  buildingId: string;
  name: string;
  createdAt: string;
}

export interface ParkingRecord {
  id: string;
  buildingId: string;
  zoneId: string | null;
  level: string;
  lotNumber: string;
  parkedOn: string;
  createdAt: string;
}

/** One in-memory store shared by the fake building and parking repositories. */
export interface FakeData {
  buildings: BuildingRecord[];
  zones: ZoneRecord[];
  parkings: ParkingRecord[];
}

export function createFakeData(): FakeData {
  return { buildings: [], zones: [], parkings: [] };
}
