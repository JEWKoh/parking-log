/**
 * The Expo adapters of the photos module, with the Expo packages replaced by recording stand-ins.
 * The packages are mocked as virtual modules so these tests do not depend on a native build.
 */
const PICKER_FUNCTIONS = [
  'launchImageLibraryAsync',
  'launchCameraAsync',
  'requestCameraPermissionsAsync',
  'getPendingResultAsync',
] as const;
const LIBRARY_FUNCTIONS = [
  'saveToLibraryAsync',
  'requestPermissionsAsync',
  'getPermissionsAsync',
  // Functions the app must never call. They exist here only to prove that.
  'createAssetAsync',
  'deleteAssetsAsync',
  'createAlbumAsync',
  'addAssetsToAlbumAsync',
  'removeAssetsFromAlbumAsync',
  'deleteAlbumsAsync',
  'getAssetsAsync',
  'getAlbumsAsync',
  'getAssetInfoAsync',
] as const;

// The factories build their own mocks: they run when the adapter is imported, which is before any
// constant of this file exists. The tests read the same mocks back with jest.requireMock below.
jest.mock(
  'expo-image-picker',
  () => Object.fromEntries(['launchImageLibraryAsync', 'launchCameraAsync', 'requestCameraPermissionsAsync', 'getPendingResultAsync'].map((name) => [name, jest.fn()])),
  {},
);
jest.mock(
  'expo-media-library/legacy',
  () =>
    Object.fromEntries(
      [
        'saveToLibraryAsync',
        'requestPermissionsAsync',
        'getPermissionsAsync',
        'createAssetAsync',
        'deleteAssetsAsync',
        'createAlbumAsync',
        'addAssetsToAlbumAsync',
        'removeAssetsFromAlbumAsync',
        'deleteAlbumsAsync',
        'getAssetsAsync',
        'getAlbumsAsync',
        'getAssetInfoAsync',
      ].map((name) => [name, jest.fn()]),
    ),
  {},
);

import { createCameraPort, createGalleryPort, type CameraMark } from '@/features/photos/adapters';

const picker = jest.requireMock('expo-image-picker') as Record<(typeof PICKER_FUNCTIONS)[number], jest.Mock>;
const library = jest.requireMock('expo-media-library/legacy') as Record<(typeof LIBRARY_FUNCTIONS)[number], jest.Mock>;

const URI = 'file:///cache/photo-1.jpg';
const forbidden = Object.keys(library).filter((name) => !['saveToLibraryAsync', 'requestPermissionsAsync', 'getPermissionsAsync'].includes(name));

/** An in-memory camera mark, the flag that says the camera screen is open. */
function fakeMark(set = false): CameraMark & { set: jest.Mock; clear: jest.Mock; isSet: jest.Mock } {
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

function expectNoForbiddenCall(): void {
  for (const name of forbidden) expect({ name, calls: (library as Record<string, jest.Mock>)[name]!.mock.calls.length }).toEqual({ name, calls: 0 });
}

beforeEach(() => {
  jest.resetAllMocks();
  library.getPermissionsAsync.mockResolvedValue({ granted: true });
  library.requestPermissionsAsync.mockResolvedValue({ granted: true });
  library.saveToLibraryAsync.mockResolvedValue(undefined);
  picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: true });
  picker.launchCameraAsync.mockResolvedValue({ canceled: false, assets: [{ uri: URI }] });
  picker.launchImageLibraryAsync.mockResolvedValue({ canceled: false, assets: [{ uri: URI }] });
  picker.getPendingResultAsync.mockResolvedValue([]);
});

describe('camera port', () => {
  it('T-PHOTO-070: the camera opens only when the permission is granted, and a refusal is reported without opening it', async () => {
    const camera = createCameraPort(fakeMark());
    await expect(camera.takePhoto()).resolves.toEqual({ status: 'taken', image: { uri: URI } });
    expect(picker.launchCameraAsync).toHaveBeenCalledTimes(1);

    picker.launchCameraAsync.mockClear();
    picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: false });
    await expect(camera.takePhoto()).resolves.toEqual({ status: 'denied' });
    expect(picker.launchCameraAsync).not.toHaveBeenCalled();

    picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: true });
    picker.launchCameraAsync.mockResolvedValue({ canceled: true, assets: null });
    await expect(camera.takePhoto()).resolves.toEqual({ status: 'cancelled' });
  });

  it('T-PHOTO-071: a result that Android held back is read with getPendingResultAsync, and cancelled or failed entries are ignored', async () => {
    picker.getPendingResultAsync.mockResolvedValue([
      { canceled: false, assets: [{ uri: 'file:///cache/pending-1.jpg' }] },
      { canceled: true, assets: null },
      { code: 'ERR_CAMERA', message: 'camera failed' },
      { canceled: false, assets: [{ uri: 'file:///cache/pending-2.jpg' }] },
    ]);
    const mark = fakeMark(true);
    const found = await createCameraPort(mark).recoverPending();
    expect(picker.getPendingResultAsync).toHaveBeenCalledTimes(1);
    expect(found).toEqual([
      { uri: 'file:///cache/pending-1.jpg', taken: true },
      { uri: 'file:///cache/pending-2.jpg', taken: true },
    ]);
    expect(mark.isSet()).toBe(false);

    picker.getPendingResultAsync.mockRejectedValue(new Error('not supported'));
    await expect(createCameraPort(fakeMark(true)).recoverPending()).resolves.toEqual([]);
  });

  it('T-PHOTO-071: the camera is marked as open only while it is open, and a held-back result without the mark is not a taken photo', async () => {
    const mark = fakeMark();
    const camera = createCameraPort(mark);
    const failure = new Error('camera process died');
    picker.launchCameraAsync.mockImplementation(() => {
      expect(mark.isSet()).toBe(true);
      return Promise.reject(failure);
    });
    await expect(camera.takePhoto()).rejects.toBe(failure);
    expect(mark.set).toHaveBeenCalledTimes(1);
    expect(mark.isSet()).toBe(false);

    picker.getPendingResultAsync.mockResolvedValue([{ canceled: false, assets: [{ uri: 'file:///cache/chosen-1.jpg' }] }]);
    await expect(camera.recoverPending()).resolves.toEqual([{ uri: 'file:///cache/chosen-1.jpg', taken: false }]);
  });
});

describe('gallery port', () => {
  it('T-PHOTO-072: choosing photos uses the system picker with the free slots as the limit and asks for no permission', async () => {
    picker.launchImageLibraryAsync.mockResolvedValue({ canceled: false, assets: [{ uri: 'file:///cache/a.jpg' }, { uri: 'file:///cache/b.jpg' }] });
    const found = await createGalleryPort().pickPhotos(2);
    expect(found).toEqual([{ uri: 'file:///cache/a.jpg' }, { uri: 'file:///cache/b.jpg' }]);
    expect(picker.launchImageLibraryAsync).toHaveBeenCalledWith(
      expect.objectContaining({ allowsMultipleSelection: true, selectionLimit: 2, mediaTypes: ['images'] }),
    );
    expect(library.requestPermissionsAsync).not.toHaveBeenCalled();
    expect(library.getPermissionsAsync).not.toHaveBeenCalled();

    picker.launchImageLibraryAsync.mockResolvedValue({ canceled: true, assets: null });
    await expect(createGalleryPort().pickPhotos(3)).resolves.toEqual([]);
  });

  it('T-PHOTO-073: a photo is saved with saveToLibraryAsync only, once, and no permission is asked when it is already granted', async () => {
    await expect(createGalleryPort().savePhoto(URI)).resolves.toBe(true);
    expect(library.saveToLibraryAsync).toHaveBeenCalledTimes(1);
    expect(library.saveToLibraryAsync).toHaveBeenCalledWith(URI);
    expect(library.requestPermissionsAsync).not.toHaveBeenCalled();
    expectNoForbiddenCall();
  });

  it('T-PHOTO-074: save permission is asked write-only when it is missing, and a refusal saves nothing and returns false', async () => {
    library.getPermissionsAsync.mockResolvedValue({ granted: false });
    await expect(createGalleryPort().savePhoto(URI)).resolves.toBe(true);
    expect(library.requestPermissionsAsync).toHaveBeenCalledWith(true);
    expect(library.saveToLibraryAsync).toHaveBeenCalledTimes(1);

    library.saveToLibraryAsync.mockClear();
    library.requestPermissionsAsync.mockResolvedValue({ granted: false });
    await expect(createGalleryPort().savePhoto(URI)).resolves.toBe(false);
    expect(library.saveToLibraryAsync).not.toHaveBeenCalled();
    expectNoForbiddenCall();
  });

  it('T-PHOTO-075: a failing gallery save returns false and does not throw', async () => {
    library.saveToLibraryAsync.mockRejectedValue(new Error('no space'));
    await expect(createGalleryPort().savePhoto(URI)).resolves.toBe(false);
    library.getPermissionsAsync.mockRejectedValue(new Error('permission check failed'));
    await expect(createGalleryPort().savePhoto(URI)).resolves.toBe(false);
    expectNoForbiddenCall();
  });

  it('T-SEC-038: the gallery port has exactly pickPhotos and savePhoto, and no scenario calls a delete, album, edit or list function', async () => {
    const port = createGalleryPort();
    expect(Object.keys(port).sort()).toEqual(['pickPhotos', 'savePhoto']);
    await port.pickPhotos(3);
    await port.savePhoto(URI);
    library.saveToLibraryAsync.mockRejectedValueOnce(new Error('failed'));
    await port.savePhoto(URI);
    expectNoForbiddenCall();
  });
});
