import { addDays } from '@/shared/date';
import { MAX_PHOTOS, PHOTO_DAYS } from '@/shared/constants';
import type { PhotoStore } from '@/features/photos';
import type { ParkingRepository } from '@/features/parking';

import { localDate } from '../helpers/app';
import { createPhotoApp, seedBuilding, type PhotoApp } from '../helpers/photo-app';
import { jpegBytes } from '../helpers/photo-fakes';

const TODAY = '2026-06-15';
const newPhoto = (name: string) => ({ fileName: name, bytes: jpegBytes({ marker: name.length }) });
const none = { add: [], remove: [] as string[] };

async function names(app: PhotoApp, parkingId: string): Promise<string[]> {
  return (await app.photos.photosOf(parkingId)).map((p) => p.fileName);
}

describe('saving a parking with photos', () => {
  let app: PhotoApp;
  let seed: Awaited<ReturnType<typeof seedBuilding>>;

  beforeEach(async () => {
    app = createPhotoApp();
    seed = await seedBuilding(app);
  });

  it('T-PHOTO-040: new photo files are written, their rows are saved with today and the list shows the count and first photo', async () => {
    const saved = await app.parking.createParking(seed.input(), { add: [newPhoto('id-90.jpg'), newPhoto('id-91.jpg')], remove: [] });
    expect(await names(app, saved.id)).toEqual(['id-90.jpg', 'id-91.jpg']);
    expect((await app.photos.photosOf(saved.id))[0]).toMatchObject({ position: 1, addedOn: TODAY });
    expect((await app.store.list()).sort()).toEqual(['id-90.jpg', 'id-91.jpg']);

    const [group] = await app.parking.listParkings();
    expect(group!.items[0]).toMatchObject({ id: saved.id, photoCount: 2, firstPhoto: 'id-90.jpg' });
  });

  it('T-PHOTO-041: a parking without photos has a count of 0 and no first photo', async () => {
    await app.parking.createParking(seed.input());
    const [group] = await app.parking.listParkings();
    expect(group!.items[0]).toMatchObject({ photoCount: 0, firstPhoto: null });
  });

  it('T-PHOTO-042: a fourth photo is refused with E_PHOTO_LIMIT and nothing is written', async () => {
    const four = Array.from({ length: MAX_PHOTOS + 1 }, (_, i) => newPhoto(`id-${90 + i}.jpg`));
    await expect(app.parking.createParking(seed.input(), { add: four, remove: [] })).rejects.toMatchObject({ code: 'E_PHOTO_LIMIT' });
    expect(await app.store.list()).toEqual([]);
    expect(await app.parking.listParkings()).toEqual([]);

    const saved = await app.parking.createParking(seed.input(), { add: four.slice(0, 2), remove: [] });
    await expect(app.parking.updateParking(saved.id, seed.input(), { add: four.slice(2), remove: [] })).rejects.toMatchObject({
      code: 'E_PHOTO_LIMIT',
    });
    expect(await names(app, saved.id)).toEqual(['id-90.jpg', 'id-91.jpg']);
    expect((await app.store.list()).sort()).toEqual(['id-90.jpg', 'id-91.jpg']);
  });

  it('T-PHOTO-042: the service refuses a fourth photo itself, even when the repository would accept it', async () => {
    const lenient = createPhotoApp({
      wrapParkingRepository: (repository) => ({
        ...repository,
        insert: () => Promise.resolve(),
        update: () => Promise.resolve(),
      }),
    });
    const input = (await seedBuilding(lenient)).input();
    const four = Array.from({ length: MAX_PHOTOS + 1 }, (_, i) => newPhoto(`id-${90 + i}.jpg`));
    await expect(lenient.parking.createParking(input, { add: four, remove: [] })).rejects.toMatchObject({ code: 'E_PHOTO_LIMIT' });
    expect(await lenient.store.list()).toEqual([]);
  });

  it('T-PHOTO-043: removing one photo makes room for a new one in the same save', async () => {
    const saved = await app.parking.createParking(seed.input(), {
      add: [newPhoto('id-90.jpg'), newPhoto('id-91.jpg'), newPhoto('id-92.jpg')],
      remove: [],
    });
    await app.parking.updateParking(saved.id, seed.input(), { add: [newPhoto('id-93.jpg')], remove: ['id-91.jpg'] });
    expect(await names(app, saved.id)).toEqual(['id-90.jpg', 'id-92.jpg', 'id-93.jpg']);
    expect((await app.store.list()).sort()).toEqual(['id-90.jpg', 'id-92.jpg', 'id-93.jpg']);
  });

  it('T-PHOTO-044: when the database write fails the new files are deleted and no parking is kept', async () => {
    const failing = createPhotoApp({
      wrapParkingRepository: (repository: ParkingRepository) => ({
        ...repository,
        insert: () => Promise.reject(new Error('database write failed')),
      }),
    });
    const s = await seedBuilding(failing);
    await expect(failing.parking.createParking(s.input(), { add: [newPhoto('id-90.jpg'), newPhoto('id-91.jpg')], remove: [] })).rejects.toThrow();
    expect(await failing.store.list()).toEqual([]);
    expect(await failing.parking.listParkings()).toEqual([]);
  });

  it('T-PHOTO-045: when the second file cannot be written the first is deleted and nothing is saved', async () => {
    let writes = 0;
    const failing = createPhotoApp({
      wrapStore: (store: PhotoStore) => ({
        ...store,
        write(fileName, bytes) {
          writes += 1;
          return writes === 2 ? Promise.reject(new Error('disk full')) : store.write(fileName, bytes);
        },
      }),
    });
    const s = await seedBuilding(failing);
    await expect(failing.parking.createParking(s.input(), { add: [newPhoto('id-90.jpg'), newPhoto('id-91.jpg')], remove: [] })).rejects.toThrow();
    expect(await failing.store.list()).toEqual([]);
    expect(await failing.parking.listParkings()).toEqual([]);
  });

  it('T-PHOTO-046: a failed edit keeps the old record, its photo rows and its files, and deletes only the new files', async () => {
    let failNext = false;
    const failing = createPhotoApp({
      wrapParkingRepository: (repository: ParkingRepository) => ({
        ...repository,
        update: (parking, changes) => (failNext ? Promise.reject(new Error('database write failed')) : repository.update(parking, changes)),
      }),
    });
    const s = await seedBuilding(failing);
    const saved = await failing.parking.createParking(s.input(), { add: [newPhoto('id-90.jpg')], remove: [] });

    failNext = true;
    await expect(
      failing.parking.updateParking(saved.id, s.input({ lotNumber: 'Z-99' }), { add: [newPhoto('id-91.jpg')], remove: ['id-90.jpg'] }),
    ).rejects.toThrow();

    expect((await failing.parking.getParking(saved.id))?.lotNumber).toBe('A-12');
    expect(await names(failing, saved.id)).toEqual(['id-90.jpg']);
    expect(await failing.store.list()).toEqual(['id-90.jpg']);
  });

  it('T-PHOTO-047: removing a photo changes the database first and deletes the file after, and a file that cannot be deleted does not fail the save', async () => {
    const order: string[] = [];
    const watched = createPhotoApp({
      wrapStore: (store: PhotoStore) => ({
        ...store,
        remove: async (fileName) => {
          order.push(`remove:${fileName}`);
          throw new Error('file is locked');
        },
      }),
    });
    const s = await seedBuilding(watched);
    const saved = await watched.parking.createParking(s.input(), { add: [newPhoto('id-90.jpg')], remove: [] });
    order.length = 0;

    const originalUpdate = watched.parkingRepository.update.bind(watched.parkingRepository);
    watched.parkingRepository.update = async (parking, changes) => {
      order.push('update');
      return originalUpdate(parking, changes);
    };

    await expect(watched.parking.updateParking(saved.id, s.input(), { add: [], remove: ['id-90.jpg'] })).resolves.toMatchObject({ id: saved.id });
    expect(order).toEqual(['update', 'remove:id-90.jpg']);
    expect(await names(watched, saved.id)).toEqual([]);
  });

  it('T-PHOTO-048: deleting a parking removes its photo rows first and then its files', async () => {
    const saved = await app.parking.createParking(seed.input(), { add: [newPhoto('id-90.jpg'), newPhoto('id-91.jpg')], remove: [] });
    await app.parking.deleteParking(saved.id);
    expect(await app.photoRepository.fileNames()).toEqual([]);
    expect(await app.store.list()).toEqual([]);
    expect(await app.parking.getParking(saved.id)).toBeNull();
  });

  it('T-PHOTO-049: deleting a parking whose photo file is already gone works and calls nothing on the gallery', async () => {
    const saved = await app.parking.createParking(seed.input(), { add: [newPhoto('id-90.jpg')], remove: [] });
    await app.store.remove('id-90.jpg');
    await expect(app.parking.deleteParking(saved.id)).resolves.toBeUndefined();
    expect(app.gallery.calls).toEqual([]);
    expect(app.camera.calls).toEqual([]);
  });

  it('T-PHOTO-050: removing a photo in an edit calls nothing on the gallery', async () => {
    const saved = await app.parking.createParking(seed.input(), { add: [newPhoto('id-90.jpg')], remove: [] });
    await app.parking.updateParking(saved.id, seed.input(), { add: [], remove: ['id-90.jpg'] });
    expect(await app.store.list()).toEqual([]);
    expect(app.gallery.calls).toEqual([]);
  });
});

describe('photo retention and clean-up', () => {
  let app: PhotoApp;
  let seed: Awaited<ReturnType<typeof seedBuilding>>;

  beforeEach(async () => {
    app = createPhotoApp({ now: localDate(2026, 4, 1) });
    seed = await seedBuilding(app);
  });

  /** Saves a parking with one photo added on the clock's current day. */
  async function save(parkedOn: string, fileName: string): Promise<string> {
    const saved = await app.parking.createParking(seed.input({ parkedOn }), { add: [newPhoto(fileName)], remove: [] });
    return saved.id;
  }

  function moveTo(date: string): void {
    const [year, month, day] = date.split('-').map(Number);
    app.clock.set(localDate(year!, month!, day!));
  }

  it('T-PHOTO-060: a photo is kept on day 30 and deleted on day 31 after it was added', async () => {
    await save('2026-04-01', 'id-90.jpg');
    moveTo('2026-04-02');
    const newest = await save('2026-04-02', 'id-91.jpg');
    moveTo(addDays('2026-04-01', PHOTO_DAYS));
    expect(await app.photos.cleanUp()).toMatchObject({ expired: 0 });
    expect((await app.store.list()).sort()).toEqual(['id-90.jpg', 'id-91.jpg']);

    moveTo(addDays('2026-04-01', PHOTO_DAYS + 1));
    expect(await app.photos.cleanUp()).toMatchObject({ expired: 1 });
    expect(await app.store.list()).toEqual(['id-91.jpg']);
    expect(await names(app, newest)).toEqual(['id-91.jpg']);
  });

  it('T-PHOTO-061: the photos of the most recent parking are kept however old they are', async () => {
    const older = await save('2026-03-01', 'id-90.jpg');
    const recent = await save('2026-03-20', 'id-91.jpg');
    moveTo('2026-07-01');
    await app.photos.cleanUp();
    expect(await names(app, recent)).toEqual(['id-91.jpg']);
    expect(await names(app, older)).toEqual([]);
    expect(await app.store.list()).toEqual(['id-91.jpg']);
  });

  it('T-PHOTO-062: an expired photo leaves the parking record and its other photos intact', async () => {
    const older = await save('2026-03-01', 'id-90.jpg');
    await save('2026-03-20', 'id-91.jpg');
    const before = await app.parking.getParking(older);
    moveTo('2026-07-01');
    await app.photos.cleanUp();
    expect(await app.parking.getParking(older)).toEqual(before);
    expect(await app.photos.photosOf(older)).toEqual([]);
  });

  it('T-PHOTO-063: expiring photos calls nothing on the gallery or the camera', async () => {
    await save('2026-03-01', 'id-90.jpg');
    await save('2026-03-20', 'id-91.jpg');
    moveTo('2026-07-01');
    await app.photos.cleanUp();
    expect(app.gallery.calls).toEqual([]);
    // Clean-up reads the pending camera result once (K-2.7.2) and never opens the camera.
    expect(app.camera.calls).toEqual(['recoverPending']);
  });

  it('T-PHOTO-064: files that no record uses are removed, files that a record uses stay', async () => {
    const id = await save('2026-04-01', 'id-90.jpg');
    await app.store.write('id-77.jpg', jpegBytes());
    await app.store.write('id-78.jpg', jpegBytes());
    const result = await app.photos.cleanUp();
    expect(result).toMatchObject({ orphans: 2, expired: 0 });
    expect(await app.store.list()).toEqual(['id-90.jpg']);
    expect(await names(app, id)).toEqual(['id-90.jpg']);
  });

  it('T-PHOTO-065: clean-up also clears the temporary files left by an earlier run', async () => {
    await app.photos.cleanUp();
    expect(app.temp.leftoversCleared).toBe(1);
  });

  it('T-PHOTO-065: clean-up keeps a pending camera result: the cache is not cleared and the next recovery still finds the photo', async () => {
    app.camera.pending = [{ uri: 'file:///cache/pending-1.jpg' }];
    await app.photos.cleanUp();
    expect(app.temp.leftoversCleared).toBe(0);
    const result = await app.photos.recoverPending(3);
    expect(result.photos).toHaveLength(1);
    expect(app.temp.discarded).toEqual(['file:///cache/pending-1.jpg']);
    expect((await app.photos.recoverPending(3)).photos).toEqual([]);
  });

  it('T-PHOTO-064: a file of a photo made in this session is not removed by the sweep before its save commits', async () => {
    app.gallery.picks = [{ uri: 'file:///cache/a.jpg' }];
    const { photos } = await app.photos.choosePhotos(3);
    await app.store.write(photos[0]!.fileName, photos[0]!.bytes);
    await app.store.write('id-77.jpg', jpegBytes());
    const result = await app.photos.cleanUp();
    expect(result.orphans).toBe(1);
    expect((await app.store.list()).sort()).toEqual([photos[0]!.fileName]);
  });

  it('T-PHOTO-064: one orphan that cannot be removed does not stop the sweep of the others', async () => {
    await app.store.write('id-77.jpg', jpegBytes());
    await app.store.write('id-78.jpg', jpegBytes());
    await app.store.write('id-79.jpg', jpegBytes());
    const remove = app.store.remove.bind(app.store);
    app.store.remove = (fileName) => (fileName === 'id-77.jpg' ? Promise.reject(new Error('locked')) : remove(fileName));
    const result = await app.photos.cleanUp();
    expect(result.orphans).toBe(2);
    expect(await app.store.list()).toEqual(['id-77.jpg']);
  });

  it('T-PHOTO-066: a restored database whose photo files are missing lists the records, reports each photo as not available and cleans up without error', async () => {
    const id = await save('2026-04-01', 'id-90.jpg');
    moveTo('2026-04-02');
    await save('2026-04-02', 'id-91.jpg');
    for (const fileName of await app.store.list()) await app.store.remove(fileName);

    expect(await app.photos.isAvailable('id-90.jpg')).toBe(false);
    expect(await names(app, id)).toEqual(['id-90.jpg']);
    const [group] = await app.parking.listParkings();
    expect(group!.items.map((item) => item.photoCount)).toEqual([1, 1]);

    moveTo('2026-07-01');
    await expect(app.photos.cleanUp()).resolves.toMatchObject({ expired: 1 });
    await expect(app.parking.deleteParking(id)).resolves.toBeUndefined();
  });

  it('T-PHOTO-067: clean-up runs no timer and no background task', async () => {
    jest.useFakeTimers();
    try {
      await save('2026-04-01', 'id-90.jpg');
      await app.photos.cleanUp();
      expect(jest.getTimerCount()).toBe(0);
    } finally {
      jest.useRealTimers();
    }
  });
});
