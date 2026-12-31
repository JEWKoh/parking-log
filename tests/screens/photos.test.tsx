import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { Alert, AppState, StyleSheet, type AlertButton, type AppStateStatus } from 'react-native';

import ParkingListScreen from '@/app/(tabs)/index';
import EditParkingScreen from '@/app/parking/[id]';
import NewParkingScreen from '@/app/parking/new';
import { PhotoViewer } from '@/screens/photo-viewer';
import { AppCover } from '@/shared/components/app-cover';

import { localDate } from '../helpers/app';
import { createPhotoApp, seedBuilding, toPhotoServices, type PhotoApp } from '../helpers/photo-app';
import { jpegBytes } from '../helpers/photo-fakes';
import { mockRouter, resetRouterMock, routeParams } from '../helpers/router-mock';
import { chooseBuilding, chooseLevel, pressButton, renderScreen, typeLot, waitForForm } from '../helpers/screens';

jest.mock('expo-router', () => jest.requireActual('../helpers/router-mock'));

/**
 * Screen contract of the photo section (UIUX.md 5.2).
 * Heading "Photos". One "Take photo" button and one "Choose photo" button while a slot is free, none when
 * the three slots are full. No slot numbers in the labels.
 * Filled slot buttons "Open photo <n> of <total>" and "Remove photo <n>". A missing file shows the
 * text "Photo not available". Messages have the alert role, except the gallery message (status role).
 * The viewer has testID "photo-viewer", the text "Photo <n> of <total>" and a "Close" button.
 */
const NOTE = 'Kept in the app for 30 days. Photos you take are also saved to your gallery.';
const picks = (...names: string[]) => names.map((name) => ({ uri: `file:///cache/${name}.jpg` }));
const newPhoto = (name: string) => ({ fileName: name, bytes: jpegBytes({ marker: name.length }) });

function lastAlert(spy: jest.SpyInstance): { title: string; message: string; buttons: AlertButton[] } {
  const call = spy.mock.calls.at(-1) as [string, string | undefined, AlertButton[] | undefined];
  return { title: call[0], message: call[1] ?? '', buttons: call[2] ?? [] };
}

describe('photo section on the parking form', () => {
  let app: PhotoApp;
  let alertSpy: jest.SpyInstance;

  beforeEach(() => {
    resetRouterMock();
    alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    app = createPhotoApp({ now: localDate(2026, 6, 15) });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  async function renderNew() {
    await renderScreen(<NewParkingScreen />, toPhotoServices(app));
    await waitForForm();
  }

  it('T-PHOTO-080: one Take photo and one Choose photo button show while a slot is free, and the note says how long photos are kept', async () => {
    await renderNew();
    expect(screen.getByText('Photos')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Take photo' })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: 'Choose photo' })).toHaveLength(1);
    // The visible words are the ones SPEC 10.2 names, not a short form (D-36 had "Take" and "Choose").
    expect(screen.getAllByText('Take photo')).toHaveLength(1);
    expect(screen.getAllByText('Choose photo')).toHaveLength(1);
    expect(screen.queryByText('Take')).toBeNull();
    expect(screen.queryByText('Choose')).toBeNull();
    expect(screen.getByText(NOTE)).toBeTruthy();
  });

  it('T-PHOTO-081: taking a photo adds it, saves it to the gallery once and keeps one Take photo button', async () => {
    await renderNew();
    await pressButton('Take photo');

    expect(await screen.findByRole('button', { name: 'Open photo 1 of 1' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Remove photo 1' })).toBeTruthy();
    expect(screen.getAllByText('Remove')).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: /^Take photo/ })).toHaveLength(1);
    expect(app.gallery.calls).toEqual(['savePhoto:file:///cache/camera-1.jpg']);
    expect(screen.queryByText('Added here, but not saved to your gallery')).toBeNull();
  });

  it('T-PHOTO-082: choosing from the library never fills more than the free slots, and three photos leave no Take or Choose button', async () => {
    await renderNew();
    app.gallery.picks = picks('a', 'b');
    await pressButton('Choose photo');
    expect(await screen.findByRole('button', { name: 'Open photo 2 of 2' })).toBeTruthy();
    expect(app.gallery.calls).toEqual(['pickPhotos:3']);

    app.gallery.picks = picks('c', 'd', 'e');
    await pressButton('Choose photo');
    expect(await screen.findByRole('button', { name: 'Open photo 3 of 3' })).toBeTruthy();
    expect(app.gallery.calls).toEqual(['pickPhotos:3', 'pickPhotos:1']);
    expect(screen.queryByRole('button', { name: /^Take photo/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Choose photo/ })).toBeNull();
    expect(app.gallery.calls.some((call) => call.startsWith('savePhoto'))).toBe(false);
  });

  it('T-PHOTO-083: a fourth photo is refused with the limit message and nothing more is attached', async () => {
    await renderNew();
    await pressButton('Take photo');
    await pressButton('Take photo');
    app.gallery.pickPhotos = () => Promise.resolve(picks('a', 'b', 'c'));
    await pressButton('Choose photo');

    expect(await screen.findByText('A parking can hold up to 3 photos.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Open photo 3 of 3' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Open photo 4 of 4' })).toBeNull();
  });

  it('T-PHOTO-084: a refused camera permission shows a short explanation and Choose photo still works', async () => {
    app.camera.result = { status: 'denied' };
    await renderNew();
    await pressButton('Take photo');

    const message = await screen.findByText('Camera access is off. You can still choose a photo from your library.');
    expect(message).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Open photo 1 of 1' })).toBeNull();
    expect(screen.getAllByRole('alert').length).toBeGreaterThan(0);

    app.gallery.picks = picks('a');
    await pressButton('Choose photo');
    expect(await screen.findByRole('button', { name: 'Open photo 1 of 1' })).toBeTruthy();
  });

  it('T-PHOTO-085: a photo that cannot be used shows the plain message, attaches nothing and shows no file path', async () => {
    app.processor.unreadable.add('file:///cache/camera-1.jpg');
    await renderNew();
    await pressButton('Take photo');

    expect(await screen.findByText('That photo could not be used. Please choose another.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Open photo 1 of 1' })).toBeNull();
    expect(screen.queryByText(/file:\/\/|cannot decode/)).toBeNull();
  });

  it('T-PHOTO-086: when the gallery save fails the photo is still attached and the message "Added here, but not saved to your gallery" shows', async () => {
    app.gallery.saveResult = false;
    await renderNew();
    await pressButton('Take photo');

    expect(await screen.findByText('Added here, but not saved to your gallery')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Open photo 1 of 1' })).toBeTruthy();
  });

  it('T-PHOTO-087: removing a photo asks first, says the gallery copy stays, removes it and calls nothing on the gallery', async () => {
    await renderNew();
    await pressButton('Take photo');
    await screen.findByRole('button', { name: 'Open photo 1 of 1' });
    const callsBefore = [...app.gallery.calls];

    await pressButton('Remove photo 1');
    const { title, message, buttons } = lastAlert(alertSpy);
    expect(title).toBe('Remove this photo?');
    expect(message).toContain('Your gallery copy stays.');
    expect(buttons.map((b) => b.text)).toEqual(['Cancel', 'Remove']);
    expect(buttons[1]!.style).toBe('destructive');

    await act(async () => buttons[0]!.onPress?.());
    expect(screen.getByRole('button', { name: 'Open photo 1 of 1' })).toBeTruthy();

    await act(async () => buttons[1]!.onPress?.());
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Open photo 1 of 1' })).toBeNull());
    expect(screen.queryByRole('button', { name: /^Remove photo/ })).toBeNull();
    expect(screen.getAllByRole('button', { name: /^Take photo/ })).toHaveLength(1);
    expect(app.gallery.calls).toEqual(callsBefore);
  });

  it('T-PHOTO-088: Save keeps the photos with the parking, and leaving without Save keeps no photo file', async () => {
    const { building } = await seedBuilding(app, 'Quartz Plaza Eleven');
    await renderNew();
    await chooseBuilding(building.name);
    await chooseLevel('B2');
    await typeLot('A-12');
    await pressButton('Take photo');
    await screen.findByRole('button', { name: 'Open photo 1 of 1' });
    expect(await app.store.list()).toEqual([]);

    await pressButton('Save');
    await waitFor(() => expect(mockRouter.back.mock.calls.length + mockRouter.replace.mock.calls.length).toBeGreaterThan(0));
    const [group] = await app.parking.listParkings();
    expect(group!.items[0]).toMatchObject({ photoCount: 1 });
    expect(await app.store.list()).toHaveLength(1);
  });

  it('T-PHOTO-089: a photo that Android kept back while the camera was open is attached when the form opens', async () => {
    app.camera.pending = [{ uri: 'file:///cache/pending-1.jpg' }];
    await renderNew();
    expect(await screen.findByRole('button', { name: 'Open photo 1 of 1' })).toBeTruthy();
    expect(app.camera.calls).toEqual(['recoverPending']);
    expect(app.gallery.calls).toEqual(['savePhoto:file:///cache/pending-1.jpg']);
  });

  it('T-PHOTO-090: every photo button has a label and a 48 dp target', async () => {
    await renderNew();
    await pressButton('Take photo');
    await screen.findByRole('button', { name: 'Open photo 1 of 1' });
    const buttons = screen.getAllByRole('button').filter((b) => /photo/i.test(String(b.props.accessibilityLabel ?? '')));
    expect(buttons).toHaveLength(4);
    expect(buttons.map((b) => String(b.props.accessibilityLabel)).sort()).toEqual(['Choose photo', 'Open photo 1 of 1', 'Remove photo 1', 'Take photo']);
    for (const button of buttons) {
      const style = StyleSheet.flatten(button.props.style) ?? {};
      expect(Math.max(Number(style.minHeight ?? 0), Number(style.height ?? 0))).toBeGreaterThanOrEqual(48);
      expect(Math.max(Number(style.minWidth ?? 0), Number(style.width ?? 0))).toBeGreaterThanOrEqual(48);
    }
  });
});

describe('photos when editing a parking', () => {
  let app: PhotoApp;
  let alertSpy: jest.SpyInstance;

  beforeEach(() => {
    resetRouterMock();
    alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    app = createPhotoApp({ now: localDate(2026, 6, 15) });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  async function savedWithPhotos(...names: string[]) {
    const { input } = await seedBuilding(app);
    const saved = await app.parking.createParking(input(), { add: names.map(newPhoto), remove: [] });
    routeParams.current = { id: saved.id };
    return saved;
  }

  it('T-PHOTO-091: saved photos show in their slots, and a photo whose file is gone shows "Photo not available" without an error', async () => {
    await savedWithPhotos('id-90.jpg', 'id-91.jpg');
    await app.store.remove('id-91.jpg');
    await renderScreen(<EditParkingScreen />, toPhotoServices(app));
    await waitForForm();

    expect(await screen.findByRole('button', { name: 'Open photo 1 of 2' })).toBeTruthy();
    expect(screen.getByText('Photo not available')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Remove photo 2' })).toBeTruthy();
    expect(screen.queryByText(/could not|went wrong/i)).toBeNull();
    expect(screen.getAllByRole('button', { name: /^Take photo/ })).toHaveLength(1);
  });

  it('T-PHOTO-092: removing a saved photo and pressing Save deletes its row and file and leaves the gallery alone', async () => {
    const saved = await savedWithPhotos('id-90.jpg', 'id-91.jpg');
    await renderScreen(<EditParkingScreen />, toPhotoServices(app));
    await waitForForm();
    await screen.findByRole('button', { name: 'Open photo 2 of 2' });

    await pressButton('Remove photo 1');
    await act(async () => lastAlert(alertSpy).buttons[1]!.onPress?.());
    expect(await app.store.list()).toHaveLength(2);

    await pressButton('Save');
    await waitFor(async () => expect((await app.photos.photosOf(saved.id)).map((p) => p.fileName)).toEqual(['id-91.jpg']));
    expect(await app.store.list()).toEqual(['id-91.jpg']);
    expect(app.gallery.calls).toEqual([]);
  });

  it('T-PHOTO-093: opening a photo shows it full screen with "Photo 1 of 2", and Close returns to the form', async () => {
    await savedWithPhotos('id-90.jpg', 'id-91.jpg');
    await renderScreen(<EditParkingScreen />, toPhotoServices(app));
    await waitForForm();

    await pressButton('Open photo 1 of 2');
    const viewer = await screen.findByTestId('photo-viewer');
    expect(within(viewer).getByText('Photo 1 of 2')).toBeTruthy();
    await fireEvent.press(within(viewer).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByTestId('photo-viewer')).toBeNull());
  });
});

describe('photo viewer and app cover', () => {
  afterEach(() => {
    cleanup();
    jest.restoreAllMocks();
  });

  it('T-SEC-042: the photo viewer shows the cover while the app is inactive and loses it when the app is active again', async () => {
    let handler: ((state: AppStateStatus) => void) | undefined;
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
      handler = listener;
      return { remove: jest.fn() };
    });
    await render(
      <AppCover>
        <PhotoViewer uri="file:///documents/photos/id-90.jpg" position={1} total={2} onClose={jest.fn()} />
      </AppCover>,
    );
    expect(screen.getByTestId('photo-viewer')).toBeTruthy();
    expect(screen.queryByTestId('viewer-privacy-cover')).toBeNull();

    await act(async () => handler?.('inactive'));
    expect(screen.getByTestId('viewer-privacy-cover')).toBeTruthy();
    await act(async () => handler?.('active'));
    expect(screen.queryByTestId('viewer-privacy-cover')).toBeNull();
    await act(async () => handler?.('background'));
    expect(screen.getByTestId('viewer-privacy-cover')).toBeTruthy();
  });
});

describe('photos in the parking list', () => {
  let app: PhotoApp;

  beforeEach(() => {
    resetRouterMock();
    app = createPhotoApp({ now: localDate(2026, 6, 15) });
  });

  it('T-PHOTO-094: a row shows the first photo and the count when there are several, and a row without photos has neither', async () => {
    const { building, input } = await seedBuilding(app, 'Quartz Plaza Eleven');
    const harbour = await app.buildings.addBuilding('Harbour Tower Nine');
    await app.parking.createParking(input({ parkedOn: '2026-06-10' }), {
      add: [newPhoto('id-90.jpg'), newPhoto('id-91.jpg'), newPhoto('id-92.jpg')],
      remove: [],
    });
    await app.parking.createParking({ buildingId: harbour.id, zoneId: null, level: '3', lotNumber: '7', parkedOn: '2026-06-12' });
    expect(building.name).toBe('Quartz Plaza Eleven');

    await renderScreen(<ParkingListScreen />, toPhotoServices(app));
    expect(await screen.findByText('Quartz Plaza Eleven')).toBeTruthy();
    expect(screen.getByLabelText('3 photos')).toBeTruthy();
    expect(screen.getAllByTestId('row-thumbnail')).toHaveLength(1);
  });

  it('T-PHOTO-095: a row whose first photo file is missing shows no thumbnail and no error', async () => {
    const { input } = await seedBuilding(app);
    await app.parking.createParking(input(), { add: [newPhoto('id-90.jpg')], remove: [] });
    await app.store.remove('id-90.jpg');
    await renderScreen(<ParkingListScreen />, toPhotoServices(app));
    expect(await screen.findByText('Quartz Plaza Eleven')).toBeTruthy();
    expect(screen.queryByTestId('row-thumbnail')).toBeNull();
    expect(screen.queryByText(/could not|went wrong/i)).toBeNull();
  });
});
