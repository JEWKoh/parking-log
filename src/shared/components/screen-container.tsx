import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { MAX_CONTENT_WIDTH } from '@/shared/constants';
import { usePalette } from '@/shared/theme';

interface ScreenContainerProps {
  children: ReactNode;
  edges?: readonly Edge[];
}

/** Respects the safe areas, keeps the focused field above the keyboard and limits the content width. */
export function ScreenContainer({ children, edges = ['top', 'bottom', 'left', 'right'] }: ScreenContainerProps) {
  const palette = usePalette();
  return (
    <SafeAreaView testID="screen-container" edges={edges} style={{ flex: 1, backgroundColor: palette.background }}>
      <KeyboardAvoidingView
        testID="screen-content"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1, width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' }}
      >
        {children}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
