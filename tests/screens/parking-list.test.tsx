import { fireEvent, screen, within } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import ParkingListScreen from '@/app/(tabs)/index';

import { createFakeApp, localDate, toServices } from '../helpers/app';
import { mockRouter, resetRouterMock } from '../helpers/router-mock';
import { renderScreen } from '../helpers/screens';

jest.mock('expo-router', () => jest.requireActual('../helpers/router-mock'));

describe('parking list screen', () => {
  beforeEach(() => {
    resetRouterMock();
  });

  it('T-UI-001: an empty database shows the sentence and the button', async () => {
    const app = createFakeApp();
    await renderScreen(<ParkingListScreen />, toServices(app));

    expect(await screen.findByText('No parking saved yet.')).toBeTruthy();
    const add = screen.getByRole('button', { name: 'Add parking' });
    await fireEvent.press(add);
    expect(JSON.stringify(mockRouter.push.mock.calls[0])).toContain('parking/new');
  });

  it('T-UI-011: the empty state fills the space above the button and centres its content', async () => {
    const app = createFakeApp();
    await renderScreen(<ParkingListScreen />, toServices(app));

    const empty = await screen.findByTestId('empty-state');
    const style = StyleSheet.flatten(empty.props.style);
    expect(style).toMatchObject({ flex: 1, justifyContent: 'center', alignItems: 'center' });
    expect(within(empty).getByText('No parking saved yet.')).toBeTruthy();
    expect(within(empty).queryByRole('button', { name: 'Add parking' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Add parking' })).toBeTruthy();
  });

  it('T-PARK-016: a row reads "Green Zone, B2, Lot 145" with the date "Thu 31 Dec 2026"', async () => {
    const app = createFakeApp({ now: localDate(2027, 1, 5) });
    const mall = await app.buildings.addBuilding('Mall One');
    const zone = await app.buildings.addZone(mall.id, 'Green Zone');
    await app.parking.createParking({
      buildingId: mall.id,
      zoneId: zone.id,
      level: 'B2',
      lotNumber: '145',
      parkedOn: '2026-12-31',
    });
    await renderScreen(<ParkingListScreen />, toServices(app));

    expect(await screen.findByText('Mall One')).toBeTruthy();
    expect(screen.getByText('Green Zone, B2, Lot 145')).toBeTruthy();
    expect(screen.getByText('Thu 31 Dec 2026')).toBeTruthy();
  });

  it('T-PARK-023: a row for level 3A reads "Level 3A, Lot 12" and its spoken label says the same', async () => {
    const app = createFakeApp({ now: localDate(2027, 1, 5) });
    const mall = await app.buildings.addBuilding('Mall One');
    const zone = await app.buildings.addZone(mall.id, 'Green Zone');
    await app.parking.createParking({
      buildingId: mall.id,
      zoneId: zone.id,
      level: '3a',
      lotNumber: '12',
      parkedOn: '2026-12-31',
    });
    await app.parking.createParking({
      buildingId: mall.id,
      zoneId: zone.id,
      level: '3',
      lotNumber: '13',
      parkedOn: '2026-12-30',
    });
    await renderScreen(<ParkingListScreen />, toServices(app));

    expect(await screen.findByText('Green Zone, Level 3A, Lot 12')).toBeTruthy();
    expect(screen.getByText('Green Zone, Level 3, Lot 13')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Mall One, Green Zone, Level 3A, Lot 12, Thu 31 Dec 2026' })).toBeTruthy();
  });

  it('T-PARK-024: rows for B2, Open air and typed levels keep their wording', async () => {
    const app = createFakeApp({ now: localDate(2027, 1, 5) });
    const mall = await app.buildings.addBuilding('Mall One');
    for (const level of ['B2', 'OPEN_AIR', 'mezzanine', '25']) {
      await app.parking.createParking({
        buildingId: mall.id,
        zoneId: null,
        level,
        lotNumber: '12',
        parkedOn: '2026-12-31',
      });
    }
    await renderScreen(<ParkingListScreen />, toServices(app));

    for (const text of ['B2, Lot 12', 'Open air, Lot 12', 'MEZZANINE, Lot 12', '25, Lot 12']) {
      expect(await screen.findByText(text)).toBeTruthy();
      expect(screen.getByRole('button', { name: `Mall One, ${text}, Thu 31 Dec 2026` })).toBeTruthy();
    }
    expect(screen.queryByText(/Level (B2|Open|MEZ|25)/)).toBeNull();
  });

  it('T-PARK-017: tapping a row opens the edit screen', async () => {
    const app = createFakeApp();
    const mall = await app.buildings.addBuilding('Mall One');
    const saved = await app.parking.createParking({
      buildingId: mall.id,
      zoneId: null,
      level: '3',
      lotNumber: 'A-12',
      parkedOn: app.parking.defaultDate(),
    });
    await renderScreen(<ParkingListScreen />, toServices(app));

    await fireEvent.press(await screen.findByText('Mall One'));

    expect(mockRouter.push).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(mockRouter.push.mock.calls[0])).toContain(saved.id);
  });
});
