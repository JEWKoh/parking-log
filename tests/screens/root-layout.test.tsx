import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Alert, type AlertButton } from 'react-native';

import RootLayout from '@/app/_layout';
import { AppError } from '@/shared/errors';
import { openAppServices, startAgainAndOpen } from '@/shared/open-app-services';

import { createFakeApp, toServices } from '../helpers/app';
import { resetRouterMock } from '../helpers/router-mock';

jest.mock('expo-router', () => jest.requireActual('../helpers/router-mock'));
jest.mock('@/shared/open-app-services', () => ({
  openAppServices: jest.fn(),
  startAgainAndOpen: jest.fn(),
}));

const openMock = jest.mocked(openAppServices);
const startAgainMock = jest.mocked(startAgainAndOpen);

const DAMAGED_TEXT = /saved data looks damaged/i;

function lastAlert(spy: jest.SpyInstance): { title: string; message: string; buttons: AlertButton[] } {
  const [title, message, buttons] = spy.mock.calls.at(-1) as [string, string, AlertButton[]];
  return { title, message, buttons };
}

describe('opening the database at launch', () => {
  let alertSpy: jest.SpyInstance;

  beforeEach(() => {
    resetRouterMock();
    openMock.mockReset();
    startAgainMock.mockReset();
    alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  });

  afterEach(() => {
    alertSpy.mockRestore();
  });

  it('T-DB-019: a damaged database shows Start again and no Try again', async () => {
    openMock.mockRejectedValue(new AppError('E_DB_DAMAGED'));
    await render(<RootLayout />);

    expect(await screen.findByText(DAMAGED_TEXT)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Start again' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
  });

  it('T-DB-020: Start again asks first, cancelling changes nothing and confirming starts again', async () => {
    openMock.mockRejectedValue(new AppError('E_DB_DAMAGED'));
    startAgainMock.mockResolvedValue(toServices(createFakeApp()));
    await render(<RootLayout />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Start again' }));

    const { message, buttons } = lastAlert(alertSpy);
    expect(message).toMatch(/saved parkings on this phone will be removed/i);
    expect(message).toMatch(/cannot be recovered/i);

    await act(async () => buttons.find((b) => b.style === 'cancel')?.onPress?.());
    expect(startAgainMock).not.toHaveBeenCalled();
    expect(screen.getByText(DAMAGED_TEXT)).toBeTruthy();

    await act(async () => buttons.find((b) => b.style === 'destructive')?.onPress?.());
    await waitFor(() => expect(screen.queryByText(DAMAGED_TEXT)).toBeNull());
    expect(startAgainMock).toHaveBeenCalledTimes(1);
  });

  it('T-DB-020: when Start again cannot remove a file the message is shown with Try again', async () => {
    openMock.mockRejectedValue(new AppError('E_DB_DAMAGED'));
    startAgainMock.mockRejectedValue(
      new AppError('E_VALIDATION', { message: 'The damaged data could not be removed. Try again.' }),
    );
    await render(<RootLayout />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Start again' }));
    await act(async () => lastAlert(alertSpy).buttons.find((b) => b.style === 'destructive')?.onPress?.());

    expect(await screen.findByText(/could not be removed/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Start again' })).toBeNull();
  });

  it('T-DB-025: when only the copy could not be removed Start again is offered again and the app stays closed', async () => {
    openMock.mockRejectedValue(new AppError('E_DB_DAMAGED'));
    startAgainMock.mockRejectedValue(
      new AppError('E_DB_DAMAGED', { message: 'The damaged data could not be removed. Try again.' }),
    );
    await render(<RootLayout />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Start again' }));
    await act(async () => lastAlert(alertSpy).buttons.find((b) => b.style === 'destructive')?.onPress?.());

    expect(await screen.findByText(/could not be removed/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Start again' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
    expect(openMock).toHaveBeenCalledTimes(1);
  });

  it('T-DB-021: any other open failure shows Try again and no Start again', async () => {
    openMock.mockRejectedValue(new Error('disk full'));
    await render(<RootLayout />);

    expect(await screen.findByText('Something went wrong. Nothing was changed.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Start again' })).toBeNull();
  });

  it('T-DB-022: Try again opens the database again, deletes nothing and opens the app', async () => {
    openMock.mockRejectedValueOnce(new Error('disk full'));
    openMock.mockResolvedValueOnce(toServices(createFakeApp()));
    await render(<RootLayout />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Try again' }));

    await waitFor(() => expect(screen.queryByText(/went wrong/i)).toBeNull());
    expect(openMock).toHaveBeenCalledTimes(2);
    expect(startAgainMock).not.toHaveBeenCalled();
    expect(alertSpy).not.toHaveBeenCalled();
  });
});
