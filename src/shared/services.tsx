import { createContext, useContext, type ReactElement, type ReactNode } from 'react';

import type { BuildingService } from '@/features/buildings';
import type { ParkingService } from '@/features/parking';
import type { PhotoService } from '@/features/photos';
import type { Clock } from '@/shared/types';

export interface AppServices {
  buildings: BuildingService;
  parking: ParkingService;
  photos: PhotoService;
  clock: Clock;
  /** Removes every parking, building, zone, Home mark and photo file. */
  deleteAllData(): Promise<void>;
}

const ServicesContext = createContext<AppServices | null>(null);

export function ServicesProvider(props: { services: AppServices; children: ReactNode }): ReactElement {
  return <ServicesContext.Provider value={props.services}>{props.children}</ServicesContext.Provider>;
}

export function useServices(): AppServices {
  const services = useContext(ServicesContext);
  if (!services) throw new Error('ServicesProvider is missing');
  return services;
}
