import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import type { Building } from '@/features/buildings';
import type { Parking } from '@/features/parking';
import { Button } from '@/shared/components/button';
import { EmptyState } from '@/shared/components/empty-state';
import { ScreenContainer } from '@/shared/components/screen-container';
import { AppError, messageForError } from '@/shared/errors';
import { useServices } from '@/shared/services';

import { ParkingForm } from './parking-form';

type State =
  | { status: 'loading' }
  | { status: 'missing' | 'error'; message: string }
  | { status: 'ready'; parking: Parking; building: Building | null };

interface Loaded {
  id: string;
  state: State;
}

/** Ids are UUIDs made by the app. Anything else from a link is refused before it reaches the database. */
const NOT_FOUND: State = { status: 'missing', message: messageForError(new AppError('E_NOT_FOUND')) };

const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

export function EditParkingScreen() {
  const { id } = useLocalSearchParams();
  const { parking, buildings } = useServices();
  const router = useRouter();
  const validId = typeof id === 'string' && ID_PATTERN.test(id) ? id : null;
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    if (validId === null) return;
    let current = true;
    void (async () => {
      let state: State;
      try {
        const saved = await parking.getParking(validId);
        state = saved
          ? { status: 'ready', parking: saved, building: await buildings.getBuilding(saved.buildingId) }
          : NOT_FOUND;
      } catch (error) {
        state = { status: 'error', message: messageForError(error) };
      }
      if (current) setLoaded({ id: validId, state });
    })();
    return () => {
      current = false;
    };
  }, [validId, parking, buildings]);

  const state: State =
    validId === null ? NOT_FOUND : loaded?.id === validId ? loaded.state : { status: 'loading' };

  if (state.status === 'ready') {
    return <ParkingForm parking={state.parking} initialBuilding={state.building} />;
  }
  return (
    <ScreenContainer>
      {state.status === 'loading' ? (
        <View accessibilityLabel="Loading" />
      ) : (
        <EmptyState message={state.message}>
          <Button label="Back" onPress={() => router.back()} />
        </EmptyState>
      )}
    </ScreenContainer>
  );
}
