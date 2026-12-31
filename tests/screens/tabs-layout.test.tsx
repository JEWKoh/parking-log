import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import { render } from '@testing-library/react-native';
import * as ReactNative from 'react-native';

import TabsLayout from '@/app/(tabs)/_layout';

import { darkPalette, lightPalette } from '@/shared/theme';

import { resetRouterMock, tabScreens, tabsScreenOptions } from '../helpers/router-mock';

jest.mock('expo-router', () => jest.requireActual('../helpers/router-mock'));

describe('tab layout', () => {
  beforeEach(() => {
    resetRouterMock();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('T-UI-006: the tab bar shows no Trends tab', async () => {
    await render(<TabsLayout />);

    const tabs = [...tabScreens.values()];
    expect(tabs.map((t) => t.title)).toEqual(['Parking']);
    expect(tabs.some((t) => /trends/i.test(`${t.name} ${t.title ?? ''}`))).toBe(false);

    const routeFiles = readdirSync(join(__dirname, '../../src/app'), { recursive: true }).map(String);
    expect(routeFiles.filter((file) => /trends/i.test(file))).toEqual([]);
  });

  it('T-UI-010: the home screen declares a header titled "Parking"', async () => {
    await render(<TabsLayout />);

    expect(tabScreens.get('index')).toMatchObject({ title: 'Parking', headerShown: true });
  });

  it.each([
    ['T-UI-012', 'dark', darkPalette],
    ['T-UI-013', 'light', lightPalette],
  ] as const)('%s: in %s mode the header uses that mode surface, divider and text colours', async (_id, mode, palette) => {
    jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue(mode);
    await render(<TabsLayout />);

    expect(tabsScreenOptions.current).toMatchObject({
      headerStyle: { backgroundColor: palette.surface, borderBottomColor: palette.divider },
      headerTintColor: palette.text,
    });
    expect(darkPalette.surface).not.toBe(lightPalette.surface);
  });
});
