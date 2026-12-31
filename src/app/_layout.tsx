import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { AppCover } from '@/shared/components/app-cover';
import { AppText } from '@/shared/components/app-text';
import { messageForError } from '@/shared/errors';
import { openAppServices } from '@/shared/open-app-services';
import { ServicesProvider, type AppServices } from '@/shared/services';
import { space, usePalette } from '@/shared/theme';

type State =
  | { status: 'loading' }
  | { status: 'failed'; message: string }
  | { status: 'ready'; services: AppServices };

export default function RootLayout() {
  const palette = usePalette();
  const [state, setState] = useState<State>({ status: 'loading' });

  useEffect(() => {
    let current = true;
    openAppServices()
      .then((services) => {
        if (current) setState({ status: 'ready', services });
      })
      .catch((error: unknown) => {
        if (current) setState({ status: 'failed', message: messageForError(error) });
      });
    return () => {
      current = false;
    };
  }, []);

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
      ) : (
        <View
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            padding: space.s5,
            backgroundColor: palette.background,
          }}
        >
          {state.status === 'failed' ? (
            <AppText variant="heading" accessibilityRole="alert">
              {state.message}
            </AppText>
          ) : null}
        </View>
      )}
    </AppCover>
  );
}
