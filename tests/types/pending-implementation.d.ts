/**
 * Type-only declarations for modules that FEAT-004 will implement.
 * Tests compile against these. At run time the modules do not exist yet, so the tests fail
 * with "Cannot find module". Delete each block (or this whole file) when the real module lands.
 */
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
