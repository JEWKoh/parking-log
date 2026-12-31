import { useEffect, useState, type ReactNode } from 'react';
import { AppState, StyleSheet, View } from 'react-native';

import { usePalette } from '@/shared/theme';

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
    <View style={{ flex: 1 }}>
      {children}
      {covered ? (
        <View
          testID="privacy-cover"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[StyleSheet.absoluteFill, { backgroundColor: palette.cover }]}
        />
      ) : null}
    </View>
  );
}
