/**
 * The camera-open mark when Android's held-back result cannot be read (F-FIX-01). The Expo packages
 * are replaced by recording stand-ins, as in photo-adapters.test.ts.
 */
jest.mock(
  'expo-image-picker',
  () => Object.fromEntries(['launchImageLibraryAsync', 'launchCameraAsync', 'requestCameraPermissionsAsync', 'getPendingResultAsync'].map((name) => [name, jest.fn()])),
  {},
);
jest.mock(
  'expo-media-library/legacy',
  () => Object.fromEntries(['saveToLibraryAsync', 'requestPermissionsAsync', 'getPermissionsAsync'].map((name) => [name, jest.fn()])),
  {},
);

import { createCameraPort, type CameraMark } from '@/features/photos/adapters';

const picker = jest.requireMock('expo-image-picker') as Record<'getPendingResultAsync', jest.Mock>;

function fakeMark(set: boolean): CameraMark & { set: jest.Mock; clear: jest.Mock; isSet: jest.Mock } {
  let value = set;
  return {
    set: jest.fn(() => {
      value = true;
    }),
    clear: jest.fn(() => {
      value = false;
    }),
    isSet: jest.fn(() => value),
  };
}

beforeEach(() => {
  jest.resetAllMocks();
});

describe('recoverPending when the held-back result cannot be read', () => {
  it('T-FIX-001: the camera-open mark is cleared when getPendingResultAsync throws', async () => {
    picker.getPendingResultAsync.mockRejectedValue(new Error('not supported'));
    const mark = fakeMark(true);

    await expect(createCameraPort(mark).recoverPending()).resolves.toEqual([]);

    expect(mark.clear).toHaveBeenCalled();
    expect(mark.isSet()).toBe(false);
  });

  it('T-FIX-002: a photo chosen from the library after such a failure is not treated as a taken photo', async () => {
    const mark = fakeMark(true);
    const camera = createCameraPort(mark);
    picker.getPendingResultAsync.mockRejectedValueOnce(new Error('not supported'));
    await expect(camera.recoverPending()).resolves.toEqual([]);

    picker.getPendingResultAsync.mockResolvedValue([{ canceled: false, assets: [{ uri: 'file:///cache/chosen-1.jpg' }] }]);
    await expect(camera.recoverPending()).resolves.toEqual([{ uri: 'file:///cache/chosen-1.jpg', taken: false }]);
  });
});
