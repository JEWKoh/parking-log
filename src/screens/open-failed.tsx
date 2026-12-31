import { View } from 'react-native';

import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { confirmAction } from '@/shared/components/confirm';
import { space, usePalette } from '@/shared/theme';

interface OpenFailedScreenProps {
  message: string;
  /** True only for E_DB_DAMAGED. Then "Start again" is offered, otherwise "Try again". */
  damaged: boolean;
  onTryAgain: () => void;
  onStartAgain: () => void;
}

/** Shown when the database does not open. "Try again" never deletes anything. */
export function OpenFailedScreen({ message, damaged, onTryAgain, onStartAgain }: OpenFailedScreenProps) {
  const palette = usePalette();

  function confirmStartAgain() {
    confirmAction({
      title: 'Start again?',
      message: 'The saved parkings on this phone will be removed and cannot be recovered.',
      confirmLabel: 'Remove and start again',
      onConfirm: onStartAgain,
    });
  }

  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: space.s4,
        padding: space.s5,
        backgroundColor: palette.background,
      }}
    >
      <AppText variant="heading" accessibilityRole="alert">
        {message}
      </AppText>
      {damaged ? (
        <Button variant="danger" label="Start again" onPress={confirmStartAgain} />
      ) : (
        <Button variant="primary" label="Try again" onPress={onTryAgain} />
      )}
    </View>
  );
}
