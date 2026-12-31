import { screen, waitFor } from '@testing-library/react-native';

import ParkingListScreen from '@/app/(tabs)/index';

import { localDate } from '../helpers/app';
import { createPhotoApp, seedBuilding, toPhotoServices } from '../helpers/photo-app';
import { jpegBytes } from '../helpers/photo-fakes';
import { resetRouterMock } from '../helpers/router-mock';
import { renderScreen } from '../helpers/screens';

jest.mock('expo-router', () => jest.requireActual('../helpers/router-mock'));

describe('photo clean-up on app open', () => {
  beforeEach(() => {
    resetRouterMock();
  });

  it('T-PHOTO-096: the home screen cleans up photos once, after its first content is shown', async () => {
    const app = createPhotoApp({ now: localDate(2026, 3, 1) });
    const { input } = await seedBuilding(app);
    await app.parking.createParking(input({ parkedOn: '2026-03-01' }), {
      add: [{ fileName: 'id-90.jpg', bytes: jpegBytes() }],
      remove: [],
    });
    app.clock.set(localDate(2026, 6, 1));
    await app.parking.createParking(input({ parkedOn: '2026-06-01' }), {
      add: [{ fileName: 'id-91.jpg', bytes: jpegBytes() }],
      remove: [],
    });
    app.clock.set(localDate(2026, 8, 1));

    const shownWhenCleaning: boolean[] = [];
    const clean = app.photos.cleanUp.bind(app.photos);
    app.photos.cleanUp = () => {
      shownWhenCleaning.push(screen.queryAllByText('Quartz Plaza Eleven').length > 0);
      return clean();
    };

    await renderScreen(<ParkingListScreen />, toPhotoServices(app));
    expect((await screen.findAllByText('Quartz Plaza Eleven')).length).toBe(2);
    await waitFor(() => expect(shownWhenCleaning).toEqual([true]));
    await waitFor(async () => expect(await app.store.list()).toEqual(['id-91.jpg']));
  });
});
