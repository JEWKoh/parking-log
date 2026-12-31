import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { AppCover } from '@/shared/components/app-cover';
import { OpenFailedScreen } from '@/screens/open-failed';
import { AppError, messageForError } from '@/shared/errors';
import { openAppServices, startAgainAndOpen } from '@/shared/open-app-services';
import { ServicesProvider, type AppServices } from '@/shared/services';
import { usePalette } from '@/shared/theme';

type State =
  | { status: 'loading' }
  | { status: 'failed'; message: string; damaged: boolean }
  | { status: 'ready'; services: AppServices };

function failure(error: unknown): State {
  return {
    status: 'failed',
    message: messageForError(error),
    damaged: error instanceof AppError && error.code === 'E_DB_DAMAGED',
  };
}

export default function RootLayout() {
  const palette = usePalette();
  const [state, setState] = useState<State>({ status: 'loading' });
  // Counts the attempts. A new attempt (Try again, Start again) makes older answers obsolete.
  const attempt = useRef(0);
  const mounted = useRef(true);

  const begin = useCallback((open: () => Promise<AppServices>) => {
    attempt.current += 1;
    const mine = attempt.current;
    open().then(
      (services) => {
        if (mounted.current && mine === attempt.current) setState({ status: 'ready', services });
      },
      (error: unknown) => {
        if (mounted.current && mine === attempt.current) setState(failure(error));
      },
    );
  }, []);

  const run = useCallback(
    (open: () => Promise<AppServices>) => {
      setState({ status: 'loading' });
      begin(open);
    },
    [begin],
  );

  useEffect(() => {
    mounted.current = true;
    begin(() => openAppServices());
    return () => {
      mounted.current = false;
    };
  }, [begin]);

  return (
    <AppCover>
      <StatusBar style="auto" />
      {state.status === 'ready' ? (
        <ServicesProvider services={state.services}>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="parking/new" options={{ presentation: 'modal' }} />
            <Stack.Screen name="parking/[id]" options={{ presentation: 'modal' }} />
          </Stack>
        </ServicesProvider>
      ) : state.status === 'failed' ? (
        <OpenFailedScreen
          message={state.message}
          damaged={state.damaged}
          onTryAgain={() => run(() => openAppServices())}
          onStartAgain={() => run(startAgainAndOpen)}
        />
      ) : (
        <View style={{ flex: 1, backgroundColor: palette.background }} />
      )}
    </AppCover>
  );
}
