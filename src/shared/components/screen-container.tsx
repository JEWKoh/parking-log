import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { usePalette } from '@/shared/theme';

interface ScreenContainerProps {
  children: ReactNode;
  edges?: readonly Edge[];
}

/** Respects the safe areas and keeps the focused field above the keyboard. */
export function ScreenContainer({ children, edges = ['top', 'bottom', 'left', 'right'] }: ScreenContainerProps) {
  const palette = usePalette();
  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: palette.background }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        {children}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
