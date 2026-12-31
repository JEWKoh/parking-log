import { AppError } from '@/shared/errors';

import { createPhotoApp, type PhotoApp } from '../helpers/photo-app';
import { containsText, jpegBytes } from '../helpers/photo-fakes';

const CAMERA_URI = 'file:///cache/camera-1.jpg';
const picks = (...names: string[]) => names.map((name) => ({ uri: `file:///cache/${name}.jpg` }));

describe('photo service: adding photos', () => {
  let app: PhotoApp;

  beforeEach(() => {
    app = createPhotoApp();
  });

  it('T-PHOTO-020: a taken photo is saved to the gallery once, and before the smaller app copy is made', async () => {
    const galleryCallsWhenProcessing: string[][] = [];
    const original = app.processor.process.bind(app.processor);
    app.processor.process = (uri) => {
      galleryCallsWhenProcessing.push([...app.gallery.calls]);
      return original(uri);
    };

    const result = await app.photos.takePhoto(3);

    expect(app.gallery.calls).toEqual([`savePhoto:${CAMERA_URI}`]);
    expect(galleryCallsWhenProcessing).toEqual([[`savePhoto:${CAMERA_URI}`]]);
    expect(result.photos).toHaveLength(1);
    expect(result.photos[0]!.fileName).toMatch(/^id-\d+\.jpg$/);
    expect(result).toMatchObject({ cameraDenied: false, galleryNotSaved: false, leftOut: 0 });
  });

  it('T-PHOTO-021: each taken photo is saved to the gallery once, so two photos make two saves', async () => {
    await app.photos.takePhoto(3);
    app.camera.result = { status: 'taken', image: { uri: 'file:///cache/camera-2.jpg' } };
    await app.photos.takePhoto(2);
    expect(app.gallery.calls).toEqual([`savePhoto:${CAMERA_URI}`, 'savePhoto:file:///cache/camera-2.jpg']);
  });

  it('T-PHOTO-022: a cancelled camera adds nothing and saves nothing', async () => {
    app.camera.result = { status: 'cancelled' };
    const result = await app.photos.takePhoto(3);
    expect(result).toEqual({ photos: [], cameraDenied: false, galleryNotSaved: false, leftOut: 0 });
    expect(app.gallery.calls).toEqual([]);
    expect(app.processor.calls).toEqual([]);
  });

  it('T-PHOTO-023: photos chosen from the library are not saved to the gallery again', async () => {
    app.gallery.picks = picks('a', 'b');
    const result = await app.photos.choosePhotos(3);
    expect(result.photos).toHaveLength(2);
    expect(app.gallery.calls).toEqual(['pickPhotos:3']);
    expect(app.gallery.calls.some((call) => call.startsWith('savePhoto'))).toBe(false);
    expect(app.camera.calls).toEqual([]);
  });

  for (const outcome of [false, 'throw'] as const) {
    it(`T-PHOTO-024: when the gallery save is refused or fails (${String(outcome)}) the photo is still attached and the result says it was not saved`, async () => {
      app.gallery.saveResult = outcome;
      const result = await app.photos.takePhoto(3);
      expect(result.photos).toHaveLength(1);
      expect(result.galleryNotSaved).toBe(true);
      expect(app.gallery.calls).toEqual([`savePhoto:${CAMERA_URI}`]);
    });
  }

  it('T-PHOTO-025: a refused camera permission returns cameraDenied, adds nothing, and the library still works', async () => {
    app.camera.result = { status: 'denied' };
    const denied = await app.photos.takePhoto(3);
    expect(denied).toEqual({ photos: [], cameraDenied: true, galleryNotSaved: false, leftOut: 0 });
    expect(app.processor.calls).toEqual([]);
    expect(app.gallery.calls).toEqual([]);

    app.gallery.picks = picks('a');
    expect((await app.photos.choosePhotos(3)).photos).toHaveLength(1);
  });

  it('T-PHOTO-026: a photo that cannot be decoded is refused with E_IMAGE, nothing is attached and its temporary file is deleted', async () => {
    app.processor.unreadable.add(CAMERA_URI);
    const failure = await app.photos.takePhoto(3).catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(AppError);
    expect(failure).toMatchObject({ code: 'E_IMAGE', message: 'That photo could not be used. Please choose another.' });
    expect(app.temp.discarded).toContain(CAMERA_URI);
    expect(await app.store.list()).toEqual([]);
  });

  it('T-PHOTO-027: one unreadable photo among several chosen refuses the whole choice with E_IMAGE and deletes every temporary file', async () => {
    app.gallery.picks = picks('a', 'b', 'c');
    app.processor.unreadable.add('file:///cache/b.jpg');
    await expect(app.photos.choosePhotos(3)).rejects.toMatchObject({ code: 'E_IMAGE' });
    expect(app.temp.discarded.sort()).toEqual(['file:///cache/a.jpg', 'file:///cache/b.jpg', 'file:///cache/c.jpg']);
  });

  it('T-PHOTO-028: with no free slot the camera and the library are not opened and the answer is E_PHOTO_LIMIT', async () => {
    await expect(app.photos.takePhoto(0)).rejects.toMatchObject({ code: 'E_PHOTO_LIMIT', message: 'A parking can hold up to 3 photos.' });
    await expect(app.photos.choosePhotos(0)).rejects.toMatchObject({ code: 'E_PHOTO_LIMIT' });
    expect(app.camera.calls).toEqual([]);
    expect(app.gallery.calls).toEqual([]);
  });

  it('T-PHOTO-029: choosing several photos never fills more than the free slots', async () => {
    app.gallery.picks = picks('a', 'b', 'c');
    const result = await app.photos.choosePhotos(2);
    expect(app.gallery.calls).toEqual(['pickPhotos:2']);
    expect(result.photos).toHaveLength(2);
    expect(app.processor.calls).toEqual(['file:///cache/a.jpg', 'file:///cache/b.jpg']);

    // A picker that returns too many anyway is cut to the free slots, and the rest is reported.
    app.gallery.pickPhotos = () => Promise.resolve(picks('a', 'b', 'c'));
    const cut = await app.photos.choosePhotos(1);
    expect(cut.photos).toHaveLength(1);
    expect(cut.leftOut).toBe(2);
  });

  it('T-PHOTO-030: the temporary files of taken and chosen photos are deleted once the app copy is made', async () => {
    await app.photos.takePhoto(3);
    app.gallery.picks = picks('a', 'b');
    await app.photos.choosePhotos(2);
    expect(app.temp.discarded.sort()).toEqual([CAMERA_URI, 'file:///cache/a.jpg', 'file:///cache/b.jpg'].sort());
  });

  it('T-PHOTO-031: a photo that Android returned after it closed the app is recovered, saved to the gallery once and attached', async () => {
    app.camera.pending = [{ uri: 'file:///cache/pending-1.jpg', taken: true }];
    const result = await app.photos.recoverPending(3);
    expect(app.camera.calls).toEqual(['recoverPending']);
    expect(result.photos).toHaveLength(1);
    expect(app.gallery.calls).toEqual(['savePhoto:file:///cache/pending-1.jpg']);
    expect(app.temp.discarded).toEqual(['file:///cache/pending-1.jpg']);

    const again = await app.photos.recoverPending(3);
    expect(again.photos).toEqual([]);
  });

  it('T-PHOTO-031: a recovered photo that came from the photo picker is attached and not saved to the gallery again', async () => {
    app.camera.pending = [{ uri: 'file:///cache/chosen-1.jpg', taken: false }];
    const result = await app.photos.recoverPending(3);
    expect(result.photos).toHaveLength(1);
    expect(result.galleryNotSaved).toBe(false);
    expect(app.gallery.calls).toEqual([]);
    expect(app.temp.discarded).toEqual(['file:///cache/chosen-1.jpg']);
  });

  it('T-SEC-032: the app copy has no GPS metadata even when the image processor leaves it in', async () => {
    app.processor.output = jpegBytes({ gps: true });
    const result = await app.photos.takePhoto(3);
    const bytes = result.photos[0]!.bytes;
    expect(containsText(bytes, 'GPS')).toBe(false);
    expect(containsText(bytes, 'Exif')).toBe(false);
  });

  it('T-SEC-033: a processor result that is not a JPEG is refused with E_IMAGE', async () => {
    app.processor.output = Uint8Array.from([1, 2, 3]);
    await expect(app.photos.takePhoto(3)).rejects.toMatchObject({ code: 'E_IMAGE' });
    expect(app.temp.discarded).toContain(CAMERA_URI);
  });
});
