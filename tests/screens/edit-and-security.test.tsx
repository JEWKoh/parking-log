import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Alert, AppState, Text, type AlertButton, type AppStateStatus } from 'react-native';

import EditParkingScreen from '@/app/parking/[id]';
import NewParkingScreen from '@/app/parking/new';
import { AppCover } from '@/shared/components/app-cover';
import { Sheet } from '@/shared/components/sheet';
import { AppError, messageForError, type ErrorCode } from '@/shared/errors';

import { createFakeApp, localDate, toServices, type TestApp } from '../helpers/app';
import { mockRouter, resetRouterMock, routeParams } from '../helpers/router-mock';
import {
  chooseBuilding,
  chooseLevel,
  chooseZone,
  pressButton,
  renderScreen,
  typeLot,
  waitForForm,
} from '../helpers/screens';

jest.mock('expo-router', () => jest.requireActual('../helpers/router-mock'));

function lastAlertButtons(spy: jest.SpyInstance): AlertButton[] {
  const call = spy.mock.calls.at(-1) as [string, string | undefined, AlertButton[] | undefined];
  return call[2] ?? [];
}

describe('edit parking screen and security checks', () => {
  let app: TestApp;
  let alertSpy: jest.SpyInstance;

  beforeEach(() => {
    resetRouterMock();
    alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    app = createFakeApp({ now: localDate(2026, 6, 15) });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  async function seedParking() {
    const mall = await app.buildings.addBuilding('Quartz Plaza Eleven');
    const zone = await app.buildings.addZone(mall.id, 'Amber Wing Seven');
    const saved = await app.parking.createParking({
      buildingId: mall.id,
      zoneId: zone.id,
      level: 'Mezzanine-Q',
      lotNumber: 'YAK-LOT-5521',
      parkedOn: '2026-06-10',
    });
    return { mall, zone, saved };
  }

  it('T-PARK-006: cancelling the delete confirmation keeps the parking', async () => {
    const { saved } = await seedParking();
    routeParams.current = { id: saved.id };
    await renderScreen(<EditParkingScreen />, toServices(app));
    await waitForForm();

    await pressButton('Delete');

    expect(alertSpy).toHaveBeenCalledTimes(1);
    await act(async () => {
      lastAlertButtons(alertSpy).find((b) => b.style === 'cancel')?.onPress?.();
    });
    expect(await app.parking.getParking(saved.id)).not.toBeNull();

    await pressButton('Delete');
    await act(async () => {
      lastAlertButtons(alertSpy).find((b) => b.style === 'destructive')?.onPress?.();
    });
    await waitFor(async () => expect(await app.parking.getParking(saved.id)).toBeNull());
  });

  it('T-SEC-005: a full add, edit and delete flow writes nothing from those fields to console', async () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      jest.spyOn(console, method).mockImplementation(() => undefined),
    );
    const mall = await app.buildings.addBuilding('Quartz Plaza Eleven');
    await app.buildings.addZone(mall.id, 'Amber Wing Seven');

    await renderScreen(<NewParkingScreen />, toServices(app));
    await waitForForm();
    await chooseBuilding('Quartz Plaza Eleven');
    await chooseZone('Amber Wing Seven');
    await chooseLevel('Other');
    await fireEvent.changeText(await screen.findByLabelText('Level on the sign'), 'Mezzanine-Q');
    await typeLot('YAK-LOT-5521');
    await pressButton('Save');
    await waitFor(async () => expect(await app.parking.listParkings()).toHaveLength(1));
    const saved = (await app.parking.listParkings())[0]!.items[0]!;
    await cleanup();

    routeParams.current = { id: saved.id };
    await renderScreen(<EditParkingScreen />, toServices(app));
    await waitForForm();
    await typeLot('YAK-LOT-5522');
    await pressButton('Save');
    await waitFor(async () => expect((await app.parking.getParking(saved.id))?.lotNumber).toBe('YAK-LOT-5522'));
    await pressButton('Delete');
    await act(async () => {
      lastAlertButtons(alertSpy).find((b) => b.style === 'destructive')?.onPress?.();
    });
    await waitFor(async () => expect(await app.parking.getParking(saved.id)).toBeNull());

    const logged = JSON.stringify(spies.flatMap((spy) => spy.mock.calls));
    for (const secret of ['Quartz Plaza Eleven', 'Amber Wing Seven', 'Mezzanine-Q', 'YAK-LOT-55']) {
      expect(logged).not.toContain(secret);
    }
  });

  it('T-SEC-007: a link to the add route with values fills nothing and changes nothing', async () => {
    const mall = await app.buildings.addBuilding('Quartz Plaza Eleven');
    const create = jest.spyOn(app.parking, 'createParking');
    const update = jest.spyOn(app.parking, 'updateParking');
    const remove = jest.spyOn(app.parking, 'deleteParking');
    routeParams.current = {
      buildingId: mall.id,
      building: 'Quartz Plaza Eleven',
      level: 'B2',
      lot: 'HACK-1',
      lotNumber: 'HACK-1',
      parkedOn: '2026-06-01',
      delete: 'all',
    };

    await renderScreen(<NewParkingScreen />, toServices(app));
    await waitForForm();

    expect(screen.getByLabelText('Building')).toBeTruthy();
    expect(screen.getByLabelText('Lot number').props.value).toBe('');
    expect(screen.getByText('Mon 15 Jun 2026')).toBeTruthy();
    expect(create).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
    expect(await app.parking.listParkings()).toEqual([]);
  });

  it('T-SEC-008: an invalid or unknown edit id shows a plain not-found screen', async () => {
    await seedParking();
    for (const id of ['../../etc/passwd', "1'; DROP TABLE parking; --", 'id-999', '']) {
      routeParams.current = { id };
      const view = await renderScreen(<EditParkingScreen />, toServices(app));

      expect(await screen.findByText('That item could not be found.')).toBeTruthy();
      expect(screen.queryByLabelText('Lot number')).toBeNull();
      await view.unmount();
    }
    expect(mockRouter.back).not.toHaveBeenCalled();
  });

  it('T-SEC-022: error messages for each error code contain no technical detail', async () => {
    const codes: ErrorCode[] = ['E_VALIDATION', 'E_DUPLICATE', 'E_IN_USE', 'E_NOT_FOUND', 'E_DB_DAMAGED'];
    const technical = /sql|sqlite|constraint|stack|exception|\bat \S+\(|\/|\\|undefined|null|E_[A-Z]+/i;
    for (const code of codes) {
      const message = messageForError(new AppError(code, { field: 'lot' }));
      expect(message.length).toBeGreaterThan(0);
      expect(message).not.toMatch(technical);
    }
    expect(messageForError(new AppError('E_DUPLICATE'))).toBe('That name is already saved.');
    expect(messageForError(new AppError('E_IN_USE'))).toBe(
      'This is used by a saved parking, so it cannot be deleted.',
    );
    expect(messageForError(new AppError('E_NOT_FOUND'))).toBe('That item could not be found.');
    expect(messageForError(new AppError('E_DB_DAMAGED'))).toBe(
      'The saved data looks damaged. A copy was kept. Nothing was deleted.',
    );
    expect(
      messageForError(new AppError('E_VALIDATION', { field: 'lot', message: 'Enter the lot number' })),
    ).toBe('Enter the lot number');

    const leak = 'SQLITE_CONSTRAINT: UNIQUE failed: building.name at /data/user/0/io.github/files/SQLite/x.db';
    expect(messageForError(new Error(leak))).not.toMatch(technical);

    await app.buildings.addBuilding('Harbour Tower');
    jest.spyOn(app.parking, 'createParking').mockRejectedValue(new Error(leak));
    await renderScreen(<NewParkingScreen />, toServices(app));
    await waitForForm();
    await chooseBuilding('Harbour Tower');
    await chooseLevel('B2');
    await typeLot('145');
    await pressButton('Save');

    const alerts = await screen.findAllByRole('alert');
    expect(alerts.length).toBeGreaterThan(0);
    expect(screen.queryByText(/SQLITE|\/data\/|building\.name/)).toBeNull();
  });
});

describe('neutral cover', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('T-SEC-023: the cover shows when the app state is inactive or background', async () => {
    let handler: ((state: AppStateStatus) => void) | undefined;
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
      handler = listener;
      return { remove: jest.fn() };
    });
    await render(
      <AppCover>
        <Text>Quartz Plaza Eleven</Text>
      </AppCover>,
    );
    expect(screen.queryByTestId('privacy-cover')).toBeNull();

    await act(async () => handler?.('inactive'));
    expect(screen.getByTestId('privacy-cover')).toBeTruthy();

    await act(async () => handler?.('active'));
    expect(screen.queryByTestId('privacy-cover')).toBeNull();

    await act(async () => handler?.('background'));
    expect(screen.getByTestId('privacy-cover')).toBeTruthy();
  });

  it('T-SEC-025: an open sheet shows the cover while the app is inactive and loses it when active', async () => {
    let handler: ((state: AppStateStatus) => void) | undefined;
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
      handler = listener;
      return { remove: jest.fn() };
    });
    await render(
      <AppCover>
        <Sheet title="Building" onClose={jest.fn()} contentTestID="sheet-content">
          <Text>Quartz Plaza Eleven</Text>
        </Sheet>
      </AppCover>,
    );
    expect(screen.queryByTestId('sheet-privacy-cover')).toBeNull();

    await act(async () => handler?.('inactive'));
    expect(screen.getByTestId('sheet-privacy-cover')).toBeTruthy();

    await act(async () => handler?.('active'));
    expect(screen.queryByTestId('sheet-privacy-cover')).toBeNull();

    await act(async () => handler?.('background'));
    expect(screen.getByTestId('sheet-privacy-cover')).toBeTruthy();
  });
});
