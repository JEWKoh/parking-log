import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { PhotoViewer } from '@/screens/photo-viewer';
import { Sheet } from '@/shared/components/sheet';
import { AppText } from '@/shared/components/app-text';
import { space } from '@/shared/theme';

function metrics(inset: number) {
  return {
    frame: { x: 0, y: 0, width: 390, height: 844 },
    insets: { top: inset, right: inset, bottom: inset, left: inset },
  };
}

function contentPadding(testID: string): number | undefined {
  const style = StyleSheet.flatten(screen.getByTestId(testID).props.contentContainerStyle);
  return style?.paddingBottom ?? style?.padding;
}

describe('sheet and photo viewer insets (F-UI-14)', () => {
  it('T-UI-029: with a bottom inset of 48 the sheet content has the normal padding plus 48', async () => {
    await render(
      <SafeAreaProvider initialMetrics={metrics(48)}>
        <Sheet title="Level" onClose={() => undefined} contentTestID="inset-list">
          <AppText>Row</AppText>
        </Sheet>
      </SafeAreaProvider>,
    );
    expect(contentPadding('inset-list')).toBe(space.s4 + 48);
  });

  it('T-UI-030: with insets of 48 the photo viewer pads its frame by them, the bottom one included', async () => {
    await render(
      <SafeAreaProvider initialMetrics={metrics(48)}>
        <PhotoViewer uri="file:///photo.jpg" position={1} total={3} onClose={() => undefined} />
      </SafeAreaProvider>,
    );
    const style = StyleSheet.flatten(screen.getByTestId('photo-viewer').props.style);
    expect(style).toEqual(
      expect.objectContaining({ paddingTop: 48, paddingBottom: 48, paddingLeft: 48, paddingRight: 48 }),
    );
  });

  it('T-UI-031: without a safe-area provider the sheet padding stays the normal padding', async () => {
    await render(
      <Sheet title="Level" onClose={() => undefined} contentTestID="plain-list">
        <AppText>Row</AppText>
      </Sheet>,
    );
    expect(contentPadding('plain-list')).toBe(space.s4);
  });
});
