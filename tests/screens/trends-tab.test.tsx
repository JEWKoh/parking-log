import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { render } from '@testing-library/react-native';

import TabsLayout from '@/app/(tabs)/_layout';
import TrendsTab from '@/app/(tabs)/trends';

import { resetRouterMock, tabScreens } from '../helpers/router-mock';

jest.mock('expo-router', () => jest.requireActual('../helpers/router-mock'));

describe('Trends tab', () => {
  beforeEach(() => {
    resetRouterMock();
  });

  it('T-TREND-001: the tab bar shows the tabs Parking and Trends, in that order, each with a header', async () => {
    await render(<TabsLayout />);

    const tabs = [...tabScreens.values()];
    expect(tabs.map((t) => [t.name, t.title])).toEqual([
      ['index', 'Parking'],
      ['trends', 'Trends'],
    ]);
    expect(tabScreens.get('trends')).toMatchObject({ title: 'Trends', headerShown: true });
  });

  it('T-TREND-002: the Trends route is one thin file that renders the screen', () => {
    expect(typeof TrendsTab).toBe('function');
    const source = readFileSync(join(__dirname, '../../src/app/(tabs)/trends.tsx'), 'utf8');
    expect(source.split('\n').filter((line) => line.trim() !== '').length).toBeLessThanOrEqual(6);
    expect(source).toContain("from '@/screens/trends'");
  });
});
