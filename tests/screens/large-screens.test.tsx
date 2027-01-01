import { cleanup, render, screen } from '@testing-library/react-native';
import { Dimensions, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import NewParkingScreen from '@/app/parking/new';
import { ScreenContainer } from '@/shared/components/screen-container';
import { AppText } from '@/shared/components/app-text';
import { MAX_CONTENT_WIDTH } from '@/shared/constants';

import { createFakeApp, localDate, toServices } from '../helpers/app';
import { resetRouterMock } from '../helpers/router-mock';
import { renderScreen, waitForForm } from '../helpers/screens';

jest.mock('expo-router', () => jest.requireActual('../helpers/router-mock'));

function metrics(width: number, height: number) {
  return {
    frame: { x: 0, y: 0, width, height },
    insets: { top: 24, right: 0, bottom: 48, left: 0 },
  };
}

describe('edge to edge and large screens (F-STORE-02, F-STORE-03)', () => {
  afterEach(() => {
    cleanup();
    jest.restoreAllMocks();
  });

  it('T-STORE-005: the screen container applies the insets on all four sides', async () => {
    await render(
      <SafeAreaProvider initialMetrics={metrics(390, 844)}>
        <ScreenContainer>
          <AppText>Hello</AppText>
        </ScreenContainer>
      </SafeAreaProvider>,
    );
    const edges = screen.getByTestId('screen-container').props.edges as Record<string, string>;
    for (const side of ['top', 'right', 'bottom', 'left']) expect({ side, mode: edges[side] }).toEqual({ side, mode: 'additive' });
  });

  it('T-STORE-007: on a window 1000 dp wide the content is at most 640 dp wide and centred', async () => {
    expect(MAX_CONTENT_WIDTH).toBe(640);
    await render(
      <SafeAreaProvider initialMetrics={metrics(1000, 700)}>
        <ScreenContainer>
          <AppText>Hello</AppText>
        </ScreenContainer>
      </SafeAreaProvider>,
    );
    const style = StyleSheet.flatten(screen.getByTestId('screen-content').props.style);
    expect(style).toEqual(expect.objectContaining({ maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center', width: '100%' }));
  });

  it('T-STORE-008: at 320 by 360 the form stacks, scrolls and keeps Save in a wrapping footer', async () => {
    resetRouterMock();
    jest.spyOn(Dimensions, 'get').mockReturnValue({ width: 320, height: 360, scale: 1, fontScale: 1 });
    const app = createFakeApp({ now: localDate(2026, 6, 15) });
    await renderScreen(<NewParkingScreen />, toServices(app, jest.fn(() => Promise.resolve())));
    await waitForForm();

    expect(screen.getByTestId('form-scroll')).toBeTruthy();
    expect(StyleSheet.flatten(screen.getByTestId('level-lot-row').props.style).flexDirection).toBe('column');
    const footer = StyleSheet.flatten(screen.getByTestId('form-footer').props.style);
    expect(footer.flexWrap).toBe('wrap');
    expect(screen.getByRole('button', { name: 'Save' })).toBeTruthy();
  });
});
