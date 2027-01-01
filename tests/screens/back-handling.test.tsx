import { act, cleanup, screen, waitFor } from '@testing-library/react-native';
import { Alert, type AlertButton } from 'react-native';

import NewParkingScreen from '@/app/parking/new';

import { createFakeApp, localDate, toServices } from '../helpers/app';
import appJson from '../../app.json';
import { mockRouter, preventRemove, resetRouterMock } from '../helpers/router-mock';
import { openBuildingList, pressButton, renderScreen, typeLot, waitForForm } from '../helpers/screens';

jest.mock('expo-router', () => jest.requireActual('../helpers/router-mock'));

function buttons(spy: jest.SpyInstance): AlertButton[] {
  const call = spy.mock.calls.at(-1) as [string, string | undefined, AlertButton[] | undefined];
  return call[2] ?? [];
}

describe('back and unsaved changes (F-STORE-01)', () => {
  let alertSpy: jest.SpyInstance;

  beforeEach(async () => {
    resetRouterMock();
    alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const app = createFakeApp({ now: localDate(2026, 6, 15) });
    await app.buildings.addBuilding('Mall One');
    await renderScreen(<NewParkingScreen />, toServices(app, jest.fn(() => Promise.resolve())));
    await waitForForm();
  });

  afterEach(() => {
    cleanup();
    jest.restoreAllMocks();
  });

  // With true, React Native 0.88 hears the back button from Android 16 on only, and Android 13 to 15 leaves the app (D-59).
  it('T-STORE-001: the preview of the back gesture is off in app.json, so the app hears the back button on every version', () => {
    expect(appJson.expo.android.predictiveBackGestureEnabled).toBe(false);
  });

  it('T-STORE-002: back with an unsaved change asks "Discard changes?" and leaves only after Discard', async () => {
    await typeLot('145');
    expect(preventRemove.current?.prevent).toBe(true);

    const repeat = jest.fn();
    await act(async () => preventRemove.current?.handler({ data: { action: { type: 'GO_BACK' } }, repeat }));
    expect(alertSpy).toHaveBeenCalledTimes(1);
    expect((alertSpy.mock.calls[0] as [string])[0]).toBe('Discard changes?');
    expect(repeat).not.toHaveBeenCalled();

    const keep = buttons(alertSpy).find((b) => b.style === 'cancel');
    await act(async () => keep?.onPress?.());
    expect(repeat).not.toHaveBeenCalled();
    expect(mockRouter.back).not.toHaveBeenCalled();

    const discard = buttons(alertSpy).find((b) => b.style === 'destructive');
    expect(discard?.text).toBe('Discard');
    await act(async () => discard?.onPress?.());
    expect(repeat).toHaveBeenCalledTimes(1);
  });

  it('T-STORE-003: back with nothing to lose closes at once and a sheet closes before the form', async () => {
    expect(preventRemove.current?.prevent).toBe(false);
    await pressButton('Close');
    expect(alertSpy).not.toHaveBeenCalled();
    expect(mockRouter.back).toHaveBeenCalledTimes(1);

    mockRouter.back.mockClear();
    const list = await openBuildingList();
    // The hardware back button and the back gesture call onRequestClose of the Modal around the list.
    let modal: typeof list.parent = list.parent;
    while (modal && !modal.props.onRequestClose) modal = modal.parent;
    await act(async () => modal?.props.onRequestClose());
    await waitFor(() => expect(screen.queryByTestId('building-list')).toBeNull());
    expect(mockRouter.back).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Lot number')).toBeTruthy();
  });
});
