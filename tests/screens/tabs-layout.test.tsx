import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import { render } from '@testing-library/react-native';

import TabsLayout from '@/app/(tabs)/_layout';

import { resetRouterMock, tabScreens } from '../helpers/router-mock';

jest.mock('expo-router', () => jest.requireActual('../helpers/router-mock'));

describe('tab layout', () => {
  beforeEach(() => {
    resetRouterMock();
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
});
