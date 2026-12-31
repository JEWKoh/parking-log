import { useCallback, useEffect, useState } from 'react';

import { useServices } from '@/shared/services';

import type { BuildingCard, LevelChip, TrendsOverview } from './types';

export type Loadable<T> = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: T };

export interface LoadedView<T> {
  state: Loadable<T>;
  /** Reads again. What is on screen stays until the answer arrives. */
  reload(): void;
}

/** Runs `read` when it changes and on `reload`. An answer that arrives after a newer request is ignored. */
function useLoaded<T>(read: () => Promise<T>): LoadedView<T> {
  const [state, setState] = useState<Loadable<T>>({ status: 'loading' });
  const [round, setRound] = useState(0);

  useEffect(() => {
    let live = true;
    read().then(
      (data) => {
        if (live) setState({ status: 'ready', data });
      },
      () => {
        if (live) setState({ status: 'error' });
      },
    );
    return () => {
      live = false;
    };
  }, [read, round]);

  const reload = useCallback(() => setRound((value) => value + 1), []);
  return { state, reload };
}

/** Figures, bars and most used buildings of a range of RANGE_DAYS. */
export function useTrendsOverview(days: number): LoadedView<TrendsOverview> {
  const { trends } = useServices();
  return useLoaded(useCallback(() => trends.overview(days), [trends, days]));
}

/** One card per building with its usual levels. It does not depend on the range. */
export function useUsualLevels(): LoadedView<BuildingCard[]> {
  const { trends } = useServices();
  return useLoaded(useCallback(() => trends.usualLevels(), [trends]));
}

interface ChipState {
  buildingId: string | null;
  list: readonly LevelChip[];
}

/** The chips of a building, [] until they are read, for no building and when reading fails. */
export function useChips(buildingId: string | null): readonly LevelChip[] {
  const { trends } = useServices();
  const [chips, setChips] = useState<ChipState>({ buildingId: null, list: [] });
  useEffect(() => {
    if (buildingId === null) return;
    let live = true;
    trends.chips(buildingId).then(
      (list: LevelChip[]) => {
        if (live) setChips({ buildingId, list });
      },
      () => {
        if (live) setChips({ buildingId, list: [] });
      },
    );
    return () => {
      live = false;
    };
  }, [trends, buildingId]);
  return buildingId !== null && chips.buildingId === buildingId ? chips.list : [];
}
