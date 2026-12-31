import { Tabs } from 'expo-router';

import { usePalette } from '@/shared/theme';

/** Two tabs, Parking and Trends, each with a header of its own name. */
export default function TabsLayout() {
  const palette = usePalette();
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: palette.surface, borderBottomColor: palette.divider },
        headerTintColor: palette.text,
        tabBarActiveTintColor: palette.accent,
        tabBarInactiveTintColor: palette.textMuted,
        tabBarStyle: { backgroundColor: palette.surface, borderTopColor: palette.divider },
        tabBarIcon: () => null,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Parking', headerShown: true }} />
      <Tabs.Screen name="trends" options={{ title: 'Trends', headerShown: true }} />
    </Tabs>
  );
}
