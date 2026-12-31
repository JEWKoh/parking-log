/**
 * Chips on the add parking form (design.md section 7): after a building is chosen, up to 3 buttons
 * with the testID "chip", the visible words "Green Zone, B2" (zone first, then the level as the list
 * writes it) and the accessibility label "Use Green Zone, B2", under the caption "Usual here".
 */
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import NewParkingScreen from '@/app/parking/new';
import { OPEN_AIR } from '@/shared/constants';
import { addDays } from '@/shared/date';

import { localDate } from '../helpers/app';
import { resetRouterMock } from '../helpers/router-mock';
import { chooseBuilding, lotValue, renderScreen, typeLot, waitForForm } from '../helpers/screens';
import { createFakeTrendsApp, type TrendsApp } from '../helpers/trends-app';

jest.mock('expo-router', () => jest.requireActual('../helpers/router-mock'));

const TODAY = '2026-06-15';
const ago = (days: number): string => addDays(TODAY, -days);

describe('chips on the form', () => {
  let app: TrendsApp;

  beforeEach(async () => {
    resetRouterMock();
    app = createFakeTrendsApp({ now: localDate(2026, 6, 15) });
    const mall = await app.buildings.addBuilding('Mall One');
    const green = await app.buildings.addZone(mall.id, 'Green Zone');
    const blue = await app.buildings.addZone(mall.id, 'Blue Zone');
    await app.buildings.addBuilding('Harbour Tower');
    await app.buildings.addBuilding('Never Used');
    // Scores: Green Zone B2 1.92, Blue Zone Open air 0.8, Blue Zone 3A 0.64, Green Zone B1 forgotten.
    await app.visit({ buildingId: mall.id, zoneId: green.id, level: 'B1', parkedOn: ago(12) });
    await app.visit({ buildingId: mall.id, zoneId: green.id, level: 'B2', parkedOn: ago(9) });
    await app.visit({ buildingId: mall.id, zoneId: green.id, level: 'B2', parkedOn: ago(8) });
    await app.visit({ buildingId: mall.id, zoneId: blue.id, level: '3A', parkedOn: ago(7) });
    await app.visit({ buildingId: mall.id, zoneId: blue.id, level: OPEN_AIR, parkedOn: ago(6) });
    await app.visit({ buildingId: mall.id, zoneId: green.id, level: 'B2', parkedOn: ago(5), lotNumber: 'ZZ-99' });
    const harbour = (await app.buildings.listBuildings()).find((b) => b.name === 'Harbour Tower')!;
    await app.visit({ buildingId: harbour.id, level: 'B1', parkedOn: ago(2), lotNumber: 'ZZ-98' });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  async function renderForm(): Promise<void> {
    await renderScreen(<NewParkingScreen />, app.services());
    await waitForForm();
  }

  const chipLabels = () => screen.queryAllByTestId('chip').map((chip) => chip.props.accessibilityLabel);

  it('T-CHIP-003: after a building is chosen its top levels show as up to 3 chips, and before that none show', async () => {
    await renderForm();
    expect(screen.queryAllByTestId('chip')).toEqual([]);
    expect(screen.queryByText('Usual here')).toBeNull();

    await chooseBuilding('Mall One');

    expect(await screen.findByText('Usual here')).toBeTruthy();
    await waitFor(() => expect(chipLabels()).toEqual(['Use Green Zone, B2', 'Use Blue Zone, Open air', 'Use Blue Zone, Level 3A']));
    expect(screen.getByText('Green Zone, B2')).toBeTruthy();
  });

  it('T-CHIP-005: a tap on a chip fills the zone and the level and leaves the lot number alone', async () => {
    await renderForm();
    await chooseBuilding('Mall One');
    await typeLot('77');

    await fireEvent.press(await screen.findByRole('button', { name: 'Use Green Zone, B2' }));

    expect(await screen.findByLabelText('Zone, Green Zone')).toBeTruthy();
    expect(screen.getByLabelText('Level, B2')).toBeTruthy();
    expect(lotValue()).toBe('77');
    expect(screen.queryByDisplayValue('ZZ-99')).toBeNull();
  });

  it('T-CHIP-006: nothing is filled without a tap, and a lot number is never suggested', async () => {
    await renderForm();
    await chooseBuilding('Mall One');
    await screen.findAllByTestId('chip');
    await act(async () => {
      await new Promise<void>((resolve) => setTimeout(resolve, 50));
    });

    expect(screen.getByLabelText('Zone')).toBeTruthy();
    expect(screen.getByLabelText('Level')).toBeTruthy();
    expect(lotValue()).toBe('');
    expect(screen.queryByText(/ZZ-99|ZZ-98/)).toBeNull();
  });

  it('T-CHIP-007: choosing another building replaces the chips, and a building with no history has none', async () => {
    await renderForm();
    await chooseBuilding('Mall One');
    await waitFor(() => expect(chipLabels()).toHaveLength(3));

    await chooseBuilding('Harbour Tower');
    await waitFor(() => expect(chipLabels()).toEqual(['Use B1']));
    expect(screen.getByLabelText('Level')).toBeTruthy();

    await chooseBuilding('Never Used');
    await waitFor(() => expect(chipLabels()).toEqual([]));
    expect(screen.queryByText('Usual here')).toBeNull();
  });

  it('T-CHIP-008: every chip is a button with a label and a 48 dp target', async () => {
    await renderForm();
    await chooseBuilding('Mall One');

    const chips = await screen.findAllByRole('button', { name: /^Use / });
    expect(chips).toHaveLength(3);
    for (const chip of chips) {
      const style = StyleSheet.flatten(chip.props.style) ?? {};
      expect(Math.max(Number(style.minHeight ?? 0), Number(style.height ?? 0))).toBeGreaterThanOrEqual(48);
    }
  });
});
