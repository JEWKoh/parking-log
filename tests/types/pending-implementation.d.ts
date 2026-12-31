/**
 * Type-only declarations for modules that FEAT-004 will implement.
 * Tests compile against these. At run time the modules do not exist yet, so the tests fail
 * with "Cannot find module". Delete each block (or this whole file) when the real module lands.
 */
declare module '@/shared/fake-data' {
  declare const brand: unique symbol;
  /** One in-memory store shared by the fake building and parking repositories. */
  export interface FakeData {
    readonly [brand]: true;
  }
  export function createFakeData(): FakeData;
}

declare module '@/shared/services' {
  import type { ReactElement, ReactNode } from 'react';
  import type { BuildingService } from '@/features/buildings/types';
  import type { ParkingService } from '@/features/parking/types';
  import type { Clock } from '@/shared/types';
  export interface AppServices {
    buildings: BuildingService;
    parking: ParkingService;
    clock: Clock;
    /** Removes every parking, building, zone and Home mark. */
    deleteAllData(): Promise<void>;
  }
  export function ServicesProvider(props: {
    services: AppServices;
    children: ReactNode;
  }): ReactElement;
}

declare module '@/shared/components/app-cover' {
  import type { ReactElement, ReactNode } from 'react';
  /** Covers its children with a neutral screen (testID "privacy-cover") while the app is not active. */
  export function AppCover(props: { children: ReactNode }): ReactElement;
}

declare module '@/features/buildings' {
  import type { BuildingService, BuildingServiceDeps } from '@/features/buildings/types';
  export * from '@/features/buildings/types';
  export function createBuildingService(deps: BuildingServiceDeps): BuildingService;
}

declare module '@/features/buildings/sqlite-repository' {
  import type { Databases } from '@/shared/db/types';
  import type { BuildingRepository } from '@/features/buildings/types';
  export function createSqliteBuildingRepository(
    databases: Pick<Databases, 'write' | 'read'>,
  ): BuildingRepository;
}

declare module '@/features/buildings/fake-repository' {
  import type { FakeData } from '@/shared/fake-data';
  import type { BuildingRepository } from '@/features/buildings/types';
  export function createFakeBuildingRepository(data: FakeData): BuildingRepository;
}

declare module '@/features/buildings/rows' {
  import type { Building, Zone } from '@/features/buildings/types';
  /** Throws when a value has the wrong type or length. */
  export function parseZoneRow(row: unknown): Zone;
  export function parseBuildingRow(row: unknown): Omit<Building, 'zones' | 'lastUsedAt'>;
}

declare module '@/features/parking' {
  import type { Database } from '@/shared/db/types';
  import type { LevelOption, ParkingService, ParkingServiceDeps } from '@/features/parking/types';
  export * from '@/features/parking/types';
  export function createParkingService(deps: ParkingServiceDeps): ParkingService;
  /** recent are stored level values, most recent first. Returns the full dropdown order. */
  export function buildLevelOptions(recent: readonly string[]): LevelOption[];
  /** "OPEN_AIR" becomes "Open air". Other values are returned unchanged. */
  export function formatLevel(level: string): string;
  /** Removes every parking, zone and building in one transaction, then checkpoints. */
  export function deleteAllData(write: Database): Promise<void>;
}

declare module '@/features/parking/sqlite-repository' {
  import type { Databases } from '@/shared/db/types';
  import type { ParkingRepository } from '@/features/parking/types';
  export function createSqliteParkingRepository(
    databases: Pick<Databases, 'write' | 'read'>,
  ): ParkingRepository;
}

declare module '@/features/parking/fake-repository' {
  import type { FakeData } from '@/shared/fake-data';
  import type { ParkingRepository } from '@/features/parking/types';
  export function createFakeParkingRepository(data: FakeData): ParkingRepository;
}

declare module '@/features/parking/rows' {
  import type { Parking } from '@/features/parking/types';
  /** Throws when a value has the wrong type or length. */
  export function parseParkingRow(row: unknown): Parking;
}

declare module '@/app/(tabs)/_layout' {
  import type { ReactElement } from 'react';
  /** Declares each tab with <Tabs.Screen name=... options={{ title }} />. */
  const TabsLayout: () => ReactElement;
  export default TabsLayout;
}

declare module '@/app/(tabs)/index' {
  import type { ReactElement } from 'react';
  const ParkingListScreen: () => ReactElement;
  export default ParkingListScreen;
}

declare module '@/app/parking/new' {
  import type { ReactElement } from 'react';
  const NewParkingScreen: () => ReactElement;
  export default NewParkingScreen;
}

declare module '@/app/parking/[id]' {
  import type { ReactElement } from 'react';
  const EditParkingScreen: () => ReactElement;
  export default EditParkingScreen;
}
