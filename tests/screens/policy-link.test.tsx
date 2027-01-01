import { cleanup, screen, within, fireEvent } from '@testing-library/react-native';
import { Linking } from 'react-native';

import NewParkingScreen from '@/app/parking/new';
import { POLICY_URL } from '@/shared/constants';

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import appJson from '../../app.json';
import makeConfig from '../../app.config';
import { createFakeApp, localDate, toServices } from '../helpers/app';
import { resetRouterMock } from '../helpers/router-mock';
import { openBuildingList, renderScreen, waitForForm } from '../helpers/screens';

jest.mock('expo-router', () => jest.requireActual('../helpers/router-mock'));

describe('the policy link in the building list (F-STORE-13)', () => {
  beforeEach(async () => {
    resetRouterMock();
    const app = createFakeApp({ now: localDate(2026, 6, 15) });
    await app.buildings.addBuilding('Mall One');
    await renderScreen(<NewParkingScreen />, toServices(app, jest.fn(() => Promise.resolve())));
    await waitForForm();
  });

  afterEach(() => {
    cleanup();
    jest.restoreAllMocks();
  });

  it('T-STORE-034: one small "Privacy policy" line ends the list and opens the policy address in the browser', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue();
    const list = await openBuildingList();
    const link = within(list).getByRole('link', { name: 'Privacy policy' });
    // It comes after the "Delete all my data" button, the last thing of the list.
    const labels = within(list)
      .getAllByRole(/button|link/)
      .map((element) => element.props.accessibilityLabel ?? '');
    expect(labels.indexOf('Privacy policy')).toBe(labels.length - 1);
    expect(labels.indexOf('Delete all my data')).toBeLessThan(labels.indexOf('Privacy policy'));
    const style = Object.assign({}, ...[link.props.style].flat(2).filter(Boolean)) as { minHeight?: number };
    expect(style.minHeight).toBeGreaterThanOrEqual(48);

    await fireEvent.press(link);
    expect(open).toHaveBeenCalledTimes(1);
    expect(open).toHaveBeenCalledWith(POLICY_URL);
    expect(screen.getByTestId('building-list')).toBeTruthy();
  });

  it('T-STORE-034: a browser that cannot open the address leaves the list open and raises no error', async () => {
    const unhandled = jest.fn();
    process.on('unhandledRejection', unhandled);
    jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('no browser'));
    const list = await openBuildingList();
    await fireEvent.press(within(list).getByRole('link', { name: 'Privacy policy' }));
    await new Promise((resolve) => setTimeout(resolve, 20));
    process.off('unhandledRejection', unhandled);
    expect(unhandled).not.toHaveBeenCalled();
    expect(screen.getByTestId('building-list')).toBeTruthy();
  });

  it('T-STORE-035: the address is one https constant used nowhere else and INTERNET stays blocked', () => {
    expect(POLICY_URL).toMatch(/^https:\/\/[a-z0-9.-]+\/[a-z0-9\-/]*$/);
    const hits: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) walk(path);
        else if (readFileSync(path, 'utf8').includes(POLICY_URL)) hits.push(path.replace(/\\/g, '/'));
      }
    };
    walk(join(__dirname, '..', '..', 'src'));
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatch(/src\/shared\/constants\.ts$/);
    const config = makeConfig({ config: appJson.expo as never });
    expect(config.android?.blockedPermissions).toContain('android.permission.INTERNET');
    expect(config.android?.permissions).not.toContain('android.permission.INTERNET');
  });
});
