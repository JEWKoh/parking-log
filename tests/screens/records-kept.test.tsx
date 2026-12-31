import { screen, waitFor } from '@testing-library/react-native';

import ParkingListScreen from '@/app/(tabs)/index';
import { addDays } from '@/shared/date';

import { localDate } from '../helpers/app';
import { resetRouterMock } from '../helpers/router-mock';
import { renderScreen } from '../helpers/screens';
import { createFakeTrendsApp, type TrendsApp } from '../helpers/trends-app';

jest.mock('expo-router', () => jest.requireActual('../helpers/router-mock'));

const TODAY = '2026-06-15';
const ago = (days: number): string => addDays(TODAY, -days);
const NAME = 'Quartz Plaza Eleven';
const LINE = 'Records are kept for 60 days.';

describe('record expiry on the parking list', () => {
  let app: TrendsApp;

  beforeEach(() => {
    resetRouterMock();
    app = createFakeTrendsApp({ now: localDate(2026, 6, 15) });
  });

  it('T-EXP-015: the list cleans up expired records once, after its first content is shown, and then shows what is left', async () => {
    const building = await app.buildings.addBuilding(NAME);
    await app.visit({ buildingId: building.id, level: 'B1', parkedOn: ago(90) });
    await app.visit({ buildingId: building.id, level: 'B2', parkedOn: ago(1) });

    const shownWhenCleaning: boolean[] = [];
    const clean = app.expiry.cleanUp.bind(app.expiry);
    const expiry = {
      cleanUp: () => {
        shownWhenCleaning.push(screen.queryAllByText(NAME).length > 0);
        return clean();
      },
    };
    await renderScreen(<ParkingListScreen />, { ...app.services(), expiry });

    expect((await screen.findAllByText(NAME)).length).toBe(2);
    await waitFor(() => expect(shownWhenCleaning).toEqual([true]));
    await waitFor(() => expect(screen.getAllByText(NAME)).toHaveLength(1));
    expect(shownWhenCleaning).toHaveLength(1);
  });

  it('T-EXP-016: the list ends with the quiet line "Records are kept for 60 days." after the last row', async () => {
    const building = await app.buildings.addBuilding(NAME);
    await app.visit({ buildingId: building.id, level: 'B2', parkedOn: ago(1) });
    await renderScreen(<ParkingListScreen />, app.services());

    const line = await screen.findByText(LINE);
    expect(line.props.accessibilityRole).not.toBe('button');
    const texts = screen.getAllByText(/./).map((node) => node.props.children);
    expect(texts.lastIndexOf(LINE)).toBeGreaterThan(texts.indexOf(NAME));
  });

  it('T-EXP-017: the empty list does not show the line', async () => {
    await renderScreen(<ParkingListScreen />, app.services());

    expect(await screen.findByText('No parking saved yet.')).toBeTruthy();
    expect(screen.queryByText(LINE)).toBeNull();
  });
});
