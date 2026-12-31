import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState, StyleSheet, View } from 'react-native';

import { usePalette } from '@/shared/theme';

const InactiveContext = createContext(false);

/** True while the app is not active. Modal windows sit above AppCover, so they draw their own cover. */
export function useAppInactive(): boolean {
  return useContext(InactiveContext);
}

/** Covers its children with a plain screen while the app is not active (app switcher). */
export function AppCover({ children }: { children: ReactNode }) {
  const palette = usePalette();
  const [covered, setCovered] = useState(false);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      setCovered(state !== 'active');
    });
    return () => subscription.remove();
  }, []);

  return (
    <InactiveContext.Provider value={covered}>
      <View style={{ flex: 1 }}>
        {children}
        {covered ? (
          <View
            testID="privacy-cover"
            style={[StyleSheet.absoluteFill, { backgroundColor: palette.cover }]}
          />
        ) : null}
      </View>
    </InactiveContext.Provider>
  );
}
