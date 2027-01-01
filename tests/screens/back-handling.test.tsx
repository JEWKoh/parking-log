import { act, cleanup, screen, waitFor } from '@testing-library/react-native';
import { Alert, BackHandler, type AlertButton } from 'react-native';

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

describe('predictive back and unsaved changes (F-STORE-01)', () => {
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

  it('T-STORE-001: predictive back is on in app.json', () => {
    expect(appJson.expo.android.predictiveBackGestureEnabled).toBe(true);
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

  describe('the back button of the phone', () => {
    let presses: Parameters<typeof BackHandler.addEventListener>[1][];

    beforeEach(() => {
      presses = [];
      jest.spyOn(BackHandler, 'addEventListener').mockImplementation((event, handler) => {
        if (event === 'hardwareBackPress') presses.push(handler);
        return { remove: () => void presses.splice(presses.indexOf(handler), 1) };
      });
    });

    /** BackHandler calls the last registered listener first and stops at the first one that returns true. */
    function pressBack(): boolean {
      for (const handler of [...presses].reverse()) if (handler(undefined as never)) return true;
      return false;
    }

    it('T-STORE-047: the hardware back button with an unsaved change asks "Discard changes?" itself and leaves only after Discard', async () => {
      // The form registers after the mount, so mount it again with the spy in place.
      cleanup();
      const app = createFakeApp({ now: localDate(2026, 6, 15) });
      await app.buildings.addBuilding('Mall One');
      await renderScreen(<NewParkingScreen />, toServices(app, jest.fn(() => Promise.resolve())));
      await waitForForm();
      await typeLot('145');

      let handled = false;
      await act(async () => {
        handled = pressBack();
      });
      expect(handled).toBe(true);
      expect(alertSpy).toHaveBeenCalledTimes(1);
      expect((alertSpy.mock.calls[0] as [string])[0]).toBe('Discard changes?');
      expect(mockRouter.back).not.toHaveBeenCalled();

      const keep = buttons(alertSpy).find((b) => b.style === 'cancel');
      expect(keep?.text).toBe('Keep editing');
      await act(async () => keep?.onPress?.());
      expect(mockRouter.back).not.toHaveBeenCalled();
      expect(screen.getByDisplayValue('145')).toBeTruthy();

      await act(async () => {
        pressBack();
      });
      expect(alertSpy).toHaveBeenCalledTimes(2);
      const discard = buttons(alertSpy).find((b) => b.style === 'destructive');
      expect(discard?.text).toBe('Discard');
      await act(async () => discard?.onPress?.());
      expect(mockRouter.back).toHaveBeenCalledTimes(1);
    });

    it('T-STORE-047: the hardware back button with nothing changed asks nothing and is left to the navigator', async () => {
      cleanup();
      const app = createFakeApp({ now: localDate(2026, 6, 15) });
      await renderScreen(<NewParkingScreen />, toServices(app, jest.fn(() => Promise.resolve())));
      await waitForForm();
      expect(presses.length).toBeGreaterThan(0);
      let handled = true;
      await act(async () => {
        handled = pressBack();
      });
      expect(handled).toBe(false);
      expect(alertSpy).not.toHaveBeenCalled();
    });
  });
});
