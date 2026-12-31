import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import { render } from '@testing-library/react-native';
import * as ReactNative from 'react-native';

import TabsLayout from '@/app/(tabs)/_layout';

import { darkPalette, lightPalette, type } from '@/shared/theme';

import { resetRouterMock, tabScreens, tabsScreenOptions } from '../helpers/router-mock';

jest.mock('expo-router', () => jest.requireActual('../helpers/router-mock'));

describe('tab layout', () => {
  beforeEach(() => {
    resetRouterMock();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('T-UI-006: the tab bar shows the two tabs Parking and Trends, in that order, each with its own header', async () => {
    await render(<TabsLayout />);

    const tabs = [...tabScreens.values()];
    expect(tabs.map((t) => t.title)).toEqual(['Parking', 'Trends']);
    expect(tabs.map((t) => t.name)).toEqual(['index', 'trends']);
    expect(tabs.every((t) => t.headerShown === true)).toBe(true);

    const routeFiles = readdirSync(join(__dirname, '../../src/app'), { recursive: true }).map(String);
    expect(routeFiles.filter((file) => /trends/i.test(file))).toEqual([join('(tabs)', 'trends.tsx')]);
  });

  it('T-UI-027: the tab names use the label size and no empty icon space is kept', async () => {
    await render(<TabsLayout />);

    expect(tabsScreenOptions.current).toMatchObject({
      tabBarIconStyle: { display: 'none' },
      tabBarLabelPosition: 'beside-icon',
      tabBarLabelStyle: type.label,
    });
  });

  it('T-UI-010: the home screen declares a header titled "Parking"', async () => {
    await render(<TabsLayout />);

    expect(tabScreens.get('index')).toMatchObject({ title: 'Parking', headerShown: true });
  });

  async function expectHeaderColours(mode: 'dark' | 'light', palette: typeof lightPalette) {
    jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue(mode);
    await render(<TabsLayout />);

    expect(tabsScreenOptions.current).toMatchObject({
      headerStyle: { backgroundColor: palette.surface, borderBottomColor: palette.divider },
      headerTintColor: palette.text,
    });
  }

  it('T-UI-012: in dark mode the header uses the dark surface, divider and text colours', async () => {
    await expectHeaderColours('dark', darkPalette);
  });

  it('T-UI-013: in light mode the header uses the light surface, divider and text colours', async () => {
    await expectHeaderColours('light', lightPalette);
  });
});
