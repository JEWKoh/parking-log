import type { ReactNode } from 'react';
import { View } from 'react-native';

import { AppText } from '@/shared/components/app-text';
import { space } from '@/shared/theme';

/** One short sentence and the action below it. */
export function EmptyState({ message, children }: { message: string; children?: ReactNode }) {
  return (
    <View
      testID="empty-state"
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.s4, padding: space.s5 }}
    >
      <AppText variant="heading">{message}</AppText>
      {children}
    </View>
  );
}
