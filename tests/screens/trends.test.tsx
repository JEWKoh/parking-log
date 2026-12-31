/**
 * Screen contract of the Trends tab (design.md section 7):
 * - radios "4 weeks" and "8 weeks" (role radio, accessibilityState.checked), default 4 weeks
 * - figures with the labels "Total parkings: <n>" and "Different buildings: <n>"
 * - testID "week-chart" holding one "week-bar" per block; a bar has the label
 *   "Week from <Thu 31 Dec 2026>, <n> parking(s)", shows the count and the start date ("3 Jun"),
 *   and has a "week-bar-fill" view that carries the bar colour
 * - heading "Most used buildings" and rows "top-building" labelled "<name>, <n> parking(s)[, Home]"
 * - heading "Where you usually park", cards "usual-card" and lines "usual-line" labelled
 *   "<Zone>, <Level text>, strength <n> of 5[, trend up|down|same]", with "dot-on" and "dot-off" dots
 * - texts: "No parkings in the last 4 weeks.", "Loading trends", "Trends could not be loaded." and "Try again"
 */
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import { Dimensions, PixelRatio, StyleSheet } from 'react-native';

import TrendsTab from '@/app/(tabs)/trends';
import { addDays, formatDisplayDate } from '@/shared/date';
import { darkPalette, lightPalette, shape } from '@/shared/theme';

import { localDate } from '../helpers/app';
import { resetRouterMock } from '../helpers/router-mock';
import { renderScreen } from '../helpers/screens';
import { createFakeTrendsApp, type TrendsApp } from '../helpers/trends-app';

jest.mock('expo-router', () => jest.requireActual('../helpers/router-mock'));

const TODAY = '2026-06-15';
const ago = (days: number): string => addDays(TODAY, -days);
const LONG_NAME = 'Grand Harbourfront Convention Centre North Wing Car Park Phase Two Block'.padEnd(80, 'X');

async function setWindow(width: number, fontScale: number): Promise<void> {
  jest.spyOn(PixelRatio, 'getFontScale').mockReturnValue(fontScale);
  await act(async () => {
    Dimensions.set({
      window: { width, height: 800, scale: 2, fontScale },
      screen: { width, height: 800, scale: 2, fontScale },
    });
  });
}

describe('Trends tab', () => {
  let app: TrendsApp;

  beforeEach(async () => {
    resetRouterMock();
    app = createFakeTrendsApp({ now: localDate(2026, 6, 15) });
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await setWindow(750, 2);
  });

  /** Mall One (Home): 3 visits in the last 4 weeks. Harbour Tower: 1 visit. Old Plaza: 1 visit 40 days ago. */
  async function seed(): Promise<void> {
    const mall = await app.buildings.addBuildingAsHome('Mall One');
    const harbour = await app.buildings.addBuilding('Harbour Tower');
    const zone = await app.buildings.addZone(harbour.id, 'Green Zone');
    const old = await app.buildings.addBuilding('Old Plaza');
    await app.visit({ buildingId: old.id, level: 'B4', parkedOn: ago(40) });
    await app.visit({ buildingId: mall.id, level: 'B3', parkedOn: ago(16) });
    await app.visit({ buildingId: mall.id, level: 'B2', parkedOn: ago(9) });
    await app.visit({ buildingId: harbour.id, zoneId: zone.id, level: 'B2', parkedOn: ago(3) });
    await app.visit({ buildingId: mall.id, level: 'B2', parkedOn: ago(2) });
  }

  async function show(services = app.services()): Promise<void> {
    await renderScreen(<TrendsTab />, services);
  }

  it('T-TREND-021: the screen opens on 4 weeks with the total and the number of different buildings', async () => {
    await seed();
    await show();

    expect(await screen.findByRole('radio', { name: '4 weeks', checked: true })).toBeTruthy();
    expect(screen.getByRole('radio', { name: '8 weeks', checked: false })).toBeTruthy();
    expect(screen.getByLabelText('Total parkings: 4')).toBeTruthy();
    expect(screen.getByLabelText('Different buildings: 2')).toBeTruthy();
  });

  it('T-TREND-022: switching to 8 weeks shows 8 bars and the figures of 56 days, and back again', async () => {
    await seed();
    await show();
    expect(await screen.findAllByTestId('week-bar')).toHaveLength(4);

    await fireEvent.press(screen.getByRole('radio', { name: '8 weeks' }));
    await waitFor(() => expect(screen.getAllByTestId('week-bar')).toHaveLength(8));
    expect(screen.getByRole('radio', { name: '8 weeks', checked: true })).toBeTruthy();
    expect(screen.getByLabelText('Total parkings: 5')).toBeTruthy();
    expect(screen.getByLabelText('Different buildings: 3')).toBeTruthy();

    await fireEvent.press(screen.getByRole('radio', { name: '4 weeks' }));
    await waitFor(() => expect(screen.getAllByTestId('week-bar')).toHaveLength(4));
    expect(screen.getByLabelText('Total parkings: 4')).toBeTruthy();
  });

  it('T-TREND-023: every bar shows its count and block start, empty weeks show 0, and each bar has a spoken label', async () => {
    await seed();
    await show();

    const bars = await screen.findAllByTestId('week-bar');
    const expected = [
      { start: '2026-05-19', count: 0, text: '19 May' },
      { start: '2026-05-26', count: 1, text: '26 May' },
      { start: '2026-06-02', count: 1, text: '2 Jun' },
      { start: '2026-06-09', count: 2, text: '9 Jun' },
    ];
    for (const [i, bar] of bars.entries()) {
      const { start, count, text } = expected[i]!;
      const words = count === 1 ? '1 parking' : `${count} parkings`;
      expect(bar.props.accessibilityLabel).toBe(`Week from ${formatDisplayDate(start)}, ${words}`);
      expect(within(bar).getByText(String(count))).toBeTruthy();
      expect(within(bar).getByText(text)).toBeTruthy();
    }
  });

  it('T-TREND-024: Most used buildings lists the busiest first with counts and the Home mark in its label', async () => {
    await seed();
    await show();

    expect(await screen.findByText('Most used buildings')).toBeTruthy();
    const rows = screen.getAllByTestId('top-building');
    expect(rows.map((row) => row.props.accessibilityLabel)).toEqual(['Mall One, 3 parkings, Home', 'Harbour Tower, 1 parking']);
  });

  it('T-TREND-025: each building has a card with its top levels, five dots, the trend, and a full spoken label', async () => {
    await seed();
    await show();

    expect(await screen.findByText('Where you usually park')).toBeTruthy();
    const cards = screen.getAllByTestId('usual-card');
    expect(cards.map((card) => within(card).getAllByText(/./)[0]?.props.children)).toEqual(['Mall One', 'Harbour Tower', 'Old Plaza']);

    const lines = within(cards[0]!).getAllByTestId('usual-line');
    expect(lines.map((line) => line.props.accessibilityLabel)).toEqual([
      'B2, strength 2 of 5, trend up',
      'B3, strength 1 of 5, trend up',
    ]);
    expect(within(lines[0]!).getAllByTestId('dot-on')).toHaveLength(2);
    expect(within(lines[0]!).getAllByTestId('dot-off')).toHaveLength(3);
    expect(within(lines[0]!).getByText('Up')).toBeTruthy();

    const harbour = within(cards[1]!).getAllByTestId('usual-line');
    expect(harbour.map((line) => line.props.accessibilityLabel)).toEqual(['Green Zone, B2, strength 1 of 5, trend up']);
    const old = within(cards[2]!).getAllByTestId('usual-line');
    expect(old.map((line) => line.props.accessibilityLabel)).toEqual(['B4, strength 1 of 5, trend down']);
    expect(within(old[0]!).getByText('Down')).toBeTruthy();
    expect(screen.queryByText(/A-12|Lot/)).toBeNull();
  });

  it('T-TREND-026: the 4 and 8 week switch does not change the cards', async () => {
    await seed();
    await show();
    await screen.findAllByTestId('usual-card');
    const labels = () => screen.getAllByTestId('usual-line').map((line) => line.props.accessibilityLabel);
    const before = labels();
    expect(screen.getAllByTestId('usual-card')).toHaveLength(3);

    await fireEvent.press(screen.getByRole('radio', { name: '8 weeks' }));
    await waitFor(() => expect(screen.getAllByTestId('week-bar')).toHaveLength(8));
    expect(screen.getAllByTestId('usual-card')).toHaveLength(3);
    expect(labels()).toEqual(before);
  });

  it('T-TREND-027: a range with no records shows one sentence and no figures or chart', async () => {
    const mall = await app.buildings.addBuilding('Mall One');
    await app.visit({ buildingId: mall.id, level: 'B2', parkedOn: ago(40) });
    await show();

    expect(await screen.findByText('No parkings in the last 4 weeks.')).toBeTruthy();
    expect(screen.queryByTestId('week-chart')).toBeNull();
    expect(screen.queryByLabelText(/^Total parkings/)).toBeNull();
    expect(screen.queryByText('Most used buildings')).toBeNull();
    // The card does not depend on the range, so it stays.
    expect(screen.getAllByTestId('usual-card')).toHaveLength(1);

    await fireEvent.press(screen.getByRole('radio', { name: '8 weeks' }));
    expect(await screen.findByLabelText('Total parkings: 1')).toBeTruthy();
    expect(screen.queryByText(/No parkings in the last/)).toBeNull();
  });

  it('T-TREND-028: while the data loads the screen says so and keeps the switch', async () => {
    const services = { ...app.services(), trends: { ...app.trends, overview: () => new Promise<never>(() => undefined) } };
    await show(services);

    expect(await screen.findByText('Loading trends')).toBeTruthy();
    expect(screen.getByRole('radio', { name: '4 weeks' })).toBeTruthy();
  });

  it('T-TREND-029: a failed load shows a plain message and Try again loads it again', async () => {
    await seed();
    let fail = true;
    const overview = (days: number) => (fail ? Promise.reject(new Error('disk is busy')) : app.trends.overview(days));
    await show({ ...app.services(), trends: { ...app.trends, overview } });

    const alert = await screen.findByRole('alert');
    expect(within(alert).getByText('Trends could not be loaded.')).toBeTruthy();
    expect(screen.queryByText(/disk is busy/)).toBeNull();

    fail = false;
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByLabelText('Total parkings: 4')).toBeTruthy();
    expect(screen.queryByText('Trends could not be loaded.')).toBeNull();
  });

  it('T-UI-020: the switch and every line have a label and a 48 dp target', async () => {
    await seed();
    await show();
    await screen.findAllByTestId('usual-line');

    const targets = [...screen.getAllByRole('radio'), ...screen.getAllByTestId('usual-line')];
    expect(targets.length).toBeGreaterThanOrEqual(5);
    for (const target of targets) {
      const label = target.props.accessibilityLabel ?? target.props['aria-label'];
      expect(typeof label === 'string' && label.length > 0).toBe(true);
      const style = StyleSheet.flatten(target.props.style) ?? {};
      expect(Math.max(Number(style.minHeight ?? 0), Number(style.height ?? 0))).toBeGreaterThanOrEqual(48);
    }
    for (const bar of screen.getAllByTestId('week-bar')) expect(typeof bar.props.accessibilityLabel).toBe('string');
  });

  it('T-UI-021: an 80-character name, one item and the largest text wrap and stay readable', async () => {
    const long = await app.buildings.addBuilding(LONG_NAME);
    await app.visit({ buildingId: long.id, level: 'B2', parkedOn: ago(1) });
    await setWindow(320, 2);
    await show();

    const row = await screen.findByTestId('top-building');
    expect(row.props.accessibilityLabel).toBe(`${LONG_NAME}, 1 parking`);
    const names = screen.getAllByText(LONG_NAME);
    expect(names.length).toBeGreaterThanOrEqual(2);
    // A name the user typed is shown whole: no line limit on any of its places.
    for (const name of names) expect(name.props.numberOfLines).toBeUndefined();
    expect(screen.getAllByTestId('week-bar')).toHaveLength(4);
    expect(screen.getAllByTestId('usual-line')).toHaveLength(1);
  });

  it('T-UI-025: 8 bars fit a 320 dp screen, with the day and the month under each other', async () => {
    await setWindow(320, 1);
    await seed();
    await show();
    await fireEvent.press(await screen.findByRole('radio', { name: '8 weeks' }));
    await waitFor(() => expect(screen.getAllByTestId('week-bar')).toHaveLength(8));

    const bars = screen.getAllByTestId('week-bar');
    const widths = bars.map((bar) => Number(StyleSheet.flatten(bar.props.style).minWidth));
    const { gap } = StyleSheet.flatten(screen.getByTestId('week-chart').props.contentContainerStyle);
    // The chart has 16 dp of padding on both sides.
    expect(widths.reduce((sum, width) => sum + width, 0) + gap * 7).toBeLessThanOrEqual(320 - 32);
    expect(within(bars.at(-1)!).getByText('9')).toBeTruthy();
    expect(within(bars.at(-1)!).getByText('Jun')).toBeTruthy();
  });

  it('T-UI-026: when large text makes the chart wider than the screen it opens at the newest week', async () => {
    const scrollToEnd = jest
      .spyOn(ReactNative.ScrollView.prototype as { scrollToEnd(options?: object): void }, 'scrollToEnd')
      .mockImplementation(() => undefined);
    await setWindow(320, 2);
    await seed();
    await show();
    const chart = await screen.findByTestId('week-chart');
    await act(async () => chart.props.onContentSizeChange?.(600, 160));
    expect(scrollToEnd).toHaveBeenCalledWith({ animated: false });
  });

  it('T-UI-028: the bar of a week with no parking is muted and the others use the accent colour', async () => {
    await seed();
    await show();
    const colours = (await screen.findAllByTestId('week-bar-fill')).map(
      (fill) => StyleSheet.flatten(fill.props.style).backgroundColor,
    );
    expect(colours).toEqual([lightPalette.divider, lightPalette.accent, lightPalette.accent, lightPalette.accent]);
  });

  it('T-UI-023: a bar has a flat foot and rounded top corners only', async () => {
    await seed();
    await show();

    const fills = await screen.findAllByTestId('week-bar-fill');
    expect(fills.length).toBeGreaterThan(0);
    for (const fill of fills) {
      const style = StyleSheet.flatten(fill.props.style);
      expect(style.borderTopLeftRadius).toBe(shape.radiusSmall);
      expect(style.borderTopRightRadius).toBe(shape.radiusSmall);
      expect(style.borderRadius).toBeUndefined();
      expect(style.borderBottomLeftRadius ?? 0).toBe(0);
      expect(style.borderBottomRightRadius ?? 0).toBe(0);
    }
  });

  it('T-UI-024: the figures, the bar counts and the building counts use tabular digits', async () => {
    await seed();
    await show();

    const figure = await screen.findByLabelText('Total parkings: 4');
    const counts = [
      within(figure).getByText('4'),
      ...screen.getAllByTestId('week-bar').map((bar) => within(bar).getByText(/^\d+$/)),
      ...screen.getAllByTestId('top-building').map((row) => within(row).getByText(/^\d+$/)),
    ];
    expect(counts.length).toBeGreaterThanOrEqual(7);
    for (const count of counts) expect(StyleSheet.flatten(count.props.style).fontVariant).toEqual(['tabular-nums']);
  });

  for (const [mode, palette] of [
    ['light', lightPalette],
    ['dark', darkPalette],
  ] as const) {
    it(`T-UI-022: in ${mode} mode the bars and dots use the colours of the theme`, async () => {
      jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue(mode);
      await seed();
      await show();

      const fills = await screen.findAllByTestId('week-bar-fill');
      expect(StyleSheet.flatten(fills.at(-1)!.props.style).backgroundColor).toBe(palette.accent);
      expect(StyleSheet.flatten(screen.getAllByTestId('dot-on')[0]!.props.style).backgroundColor).toBe(palette.dotOn);
      expect(StyleSheet.flatten(screen.getAllByTestId('dot-off')[0]!.props.style).borderColor).toBe(palette.dotOff);
    });
  }
});
