import type { Parking } from '@/features/parking/types';

import type { PhotoHarness, PhotoHarnessFactory } from './photo-harness';

const CREATED = '2026-06-01T09:00:00.000Z';

function parking(overrides: Partial<Parking> = {}): Parking {
  return {
    id: 'p-1',
    buildingId: 'b-1',
    zoneId: null,
    level: 'B2',
    lotNumber: 'A-12',
    parkedOn: '2026-06-10',
    createdAt: '2026-06-10T08:00:00.000Z',
    ...overrides,
  };
}

const photo = (fileName: string, addedOn = '2026-06-10') => ({ fileName, addedOn });

/** One contract suite for every PhotoRepository, together with the photo-aware parking writes. */
export function runPhotoRepositoryContract(factory: PhotoHarnessFactory): void {
  describe(`photo repository contract (${factory.name})`, () => {
    let h: PhotoHarness;

    beforeEach(async () => {
      h = await factory.create();
      await h.buildings.insertBuilding({ id: 'b-1', name: 'Mall One', createdAt: CREATED });
    });

    afterEach(async () => {
      await h.dispose();
    });

    it('T-PHOTO-009: photo rows are saved with the parking and listed by position', async () => {
      await h.parkings.insert(parking({ id: 'p-1' }), [photo('id-1.jpg'), photo('id-2.jpg', '2026-06-11')]);
      expect(await h.photos.listForParking('p-1')).toEqual([
        { parkingId: 'p-1', position: 1, fileName: 'id-1.jpg', addedOn: '2026-06-10' },
        { parkingId: 'p-1', position: 2, fileName: 'id-2.jpg', addedOn: '2026-06-11' },
      ]);
      expect(await h.photos.listForParking('missing')).toEqual([]);
      expect((await h.photos.fileNames()).sort()).toEqual(['id-1.jpg', 'id-2.jpg']);
    });

    it('T-PHOTO-010: an update adds and removes photos in one step and positions stay 1, 2, 3', async () => {
      await h.parkings.insert(parking(), [photo('id-1.jpg'), photo('id-2.jpg'), photo('id-3.jpg')]);
      await h.parkings.update(parking({ lotNumber: 'B-7' }), { add: [photo('id-4.jpg')], remove: ['id-1.jpg', 'id-3.jpg'] });
      expect((await h.photos.listForParking('p-1')).map((p) => [p.position, p.fileName])).toEqual([
        [1, 'id-2.jpg'],
        [2, 'id-4.jpg'],
      ]);
      expect((await h.parkings.get('p-1'))?.lotNumber).toBe('B-7');
    });

    it('T-PHOTO-011: a write that fails leaves the parking and its photos as they were', async () => {
      await h.parkings.insert(parking(), [photo('id-1.jpg')]);
      // The file name id-1.jpg is already used, so the second row is refused by the database or the fake.
      await expect(
        h.parkings.update(parking({ lotNumber: 'C-9' }), { add: [photo('id-1.jpg')], remove: [] }),
      ).rejects.toBeTruthy();
      expect((await h.parkings.get('p-1'))?.lotNumber).toBe('A-12');
      expect((await h.photos.listForParking('p-1')).map((p) => p.fileName)).toEqual(['id-1.jpg']);
      await expect(h.parkings.insert(parking({ id: 'p-2' }), [photo('id-1.jpg')])).rejects.toBeTruthy();
      expect(await h.parkings.get('p-2')).toBeNull();
    });

    it('T-PHOTO-012: deleting a parking removes its photo rows', async () => {
      await h.parkings.insert(parking(), [photo('id-1.jpg')]);
      await h.parkings.delete('p-1');
      expect(await h.photos.listForParking('p-1')).toEqual([]);
      expect(await h.photos.fileNames()).toEqual([]);
    });

    it('T-PHOTO-013: the list summary has the photo count and the first photo of each parking', async () => {
      await h.parkings.insert(parking({ id: 'p-1' }), [photo('id-1.jpg'), photo('id-2.jpg')]);
      await h.parkings.insert(parking({ id: 'p-2', parkedOn: '2026-06-11' }));
      expect(await h.photos.summaryByParking()).toEqual([{ parkingId: 'p-1', count: 2, firstFileName: 'id-1.jpg' }]);
    });

    it('T-PHOTO-014: expired photos are those added before the cutoff, except photos of the most recent parking', async () => {
      await h.parkings.insert(parking({ id: 'p-old', parkedOn: '2026-04-01', createdAt: '2026-04-01T08:00:00.000Z' }), [
        photo('id-1.jpg', '2026-05-01'),
        photo('id-2.jpg', '2026-05-16'),
      ]);
      await h.parkings.insert(parking({ id: 'p-new', parkedOn: '2026-06-10' }), [photo('id-3.jpg', '2026-05-01')]);
      const expired = await h.photos.listExpired('2026-05-16');
      expect(expired.map((p) => p.fileName)).toEqual(['id-1.jpg']);
    });

    it('T-PHOTO-015: deleting photo rows by file name leaves the parking in place', async () => {
      await h.parkings.insert(parking(), [photo('id-1.jpg'), photo('id-2.jpg')]);
      await h.photos.deleteRows(['id-1.jpg', 'unknown.jpg']);
      expect((await h.photos.listForParking('p-1')).map((p) => [p.position, p.fileName])).toEqual([[1, 'id-2.jpg']]);
      expect(await h.parkings.get('p-1')).not.toBeNull();
    });
  });
}
