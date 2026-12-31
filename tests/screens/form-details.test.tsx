import { act, cleanup, screen, within } from '@testing-library/react-native';
import { AccessibilityInfo, Dimensions, PixelRatio, StyleSheet } from 'react-native';

import NewParkingScreen from '@/app/parking/new';

import { createFakeApp, localDate, toServices, type TestApp } from '../helpers/app';
import { resetRouterMock } from '../helpers/router-mock';
import {
  chooseBuilding,
  chooseLevel,
  pressButton,
  renderScreen,
  waitForForm,
} from '../helpers/screens';

jest.mock('expo-router', () => jest.requireActual('../helpers/router-mock'));

async function setWindow(width: number, fontScale: number): Promise<void> {
  jest.spyOn(PixelRatio, 'getFontScale').mockReturnValue(fontScale);
  await act(async () => {
    Dimensions.set({
      window: { width, height: 800, scale: 2, fontScale },
      screen: { width, height: 800, scale: 2, fontScale },
    });
  });
}

describe('form details', () => {
  let app: TestApp;
  let announce: jest.SpyInstance;

  beforeEach(async () => {
    resetRouterMock();
    announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => undefined);
    // The preset already mocks AccessibilityInfo, so the spy can carry calls over from an earlier test.
    announce.mockClear();
    app = createFakeApp({ now: localDate(2026, 6, 15) });
    await app.buildings.addBuilding('Mall One');
    await app.buildings.addBuilding('Harbour Tower');
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await setWindow(750, 2);
  });

  async function renderForm() {
    await renderScreen(<NewParkingScreen />, toServices(app));
    await waitForForm();
  }

  it('T-UI-008: saving an empty form shows the building, level and lot messages at once, each beside its field', async () => {
    await renderForm();

    await pressButton('Save');

    const alerts = await screen.findAllByRole('alert');
    expect(alerts.map((alert) => within(alert).getAllByText(/./)[0]?.props.children)).toEqual([
      'Choose a building',
      'Choose a level',
      'Enter the lot number',
    ]);
    const labelNextTo = (alert: (typeof alerts)[number]) => within(alert.parent!).getAllByText(/./)[0]?.props.children;
    expect(alerts.map(labelNextTo)).toEqual(['Building', 'Level', 'Lot number']);
    expect(await app.parking.listParkings()).toEqual([]);
  });

  it('T-UI-009: only the first message is announced, once', async () => {
    await renderForm();

    await pressButton('Save');

    await screen.findAllByRole('alert');
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith('Choose a building');
    for (const alert of screen.getAllByRole('alert')) {
      expect(alert.props.accessibilityLiveRegion ?? 'none').toBe('none');
    }
  });

  it('T-LEVEL-010: the level list has the headings Used here, Open air, Basement, Levels and Other above their groups', async () => {
    const mall = (await app.buildings.listBuildings()).find((b) => b.name === 'Mall One')!;
    await app.parking.createParking({
      buildingId: mall.id,
      zoneId: null,
      level: 'B2',
      lotNumber: '1',
      parkedOn: '2026-06-10',
    });
    await renderForm();
    await chooseBuilding('Mall One');

    await pressButton(/^Level/);
    const list = await screen.findByTestId('level-list');
    const rows = within(list)
      .getAllByTestId(/^level-(option|heading)$/)
      .map((row) =>
        row.props.testID === 'level-heading'
          ? `# ${String(within(row).getAllByText(/./)[0]?.props.children)}`
          : String(row.props.accessibilityLabel),
      );

    expect(rows).toEqual([
      '# Used here',
      'B2',
      '# Open air',
      'Open air',
      '# Basement',
      'B1',
      'B2',
      'B2M',
      'B3',
      'B4',
      'B5',
      '# Levels',
      ...Array.from({ length: 21 }, (_, i) => String(i + 1)),
      '# Other',
      'Other',
    ]);
    for (const heading of within(list).getAllByTestId('level-heading')) {
      expect(heading.props.accessibilityRole).toBe('header');
    }
  });

  it('T-LEVEL-011: with no level used before there is no Used here heading', async () => {
    await renderForm();
    await chooseBuilding('Harbour Tower');

    await pressButton(/^Level/);
    const list = await screen.findByTestId('level-list');

    expect(within(list).queryByText('Used here')).toBeNull();
    expect(within(list).getAllByTestId('level-heading')).toHaveLength(4);
  });

  it('T-LEVEL-014: at 390 dp and normal text size the none, A and B choice does not wrap and shares the width', async () => {
    await setWindow(390, 1);
    await renderForm();
    await chooseBuilding('Harbour Tower');
    await chooseLevel('3');

    expect(StyleSheet.flatten(screen.getByTestId('level-lot-row').props.style)?.flexDirection).toBe('row');
    const group = screen.getByTestId('level-suffix');
    const groupStyle = StyleSheet.flatten(group.props.style);
    expect(groupStyle?.flexDirection).toBe('row');
    expect(groupStyle?.flexWrap ?? 'nowrap').toBe('nowrap');
    const radios = within(group).getAllByRole('radio');
    expect(radios).toHaveLength(3);
    for (const radio of radios) {
      const style = StyleSheet.flatten(radio.props.style);
      expect(style?.flexGrow).toBe(1);
      expect(style?.flexShrink).toBe(1);
      expect(Number(style?.minWidth)).toBeGreaterThanOrEqual(48);
    }
    await cleanup();
  });
});
