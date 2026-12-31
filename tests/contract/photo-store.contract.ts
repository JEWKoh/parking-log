import type { PhotoStoreFactory } from './photo-harness';

const BYTES = Uint8Array.from([0xff, 0xd8, 1, 2, 3, 0xff, 0xd9]);

/** One contract suite for every PhotoStore implementation. */
export function runPhotoStoreContract(factory: PhotoStoreFactory): void {
  describe(`photo store contract (${factory.name})`, () => {
    it('T-PHOTO-004: a written photo can be found, listed, read and removed', async () => {
      const store = factory.create();
      expect(await store.exists('id-1.jpg')).toBe(false);
      await store.write('id-1.jpg', BYTES);
      await store.write('id-2.jpg', BYTES);
      expect(await store.exists('id-1.jpg')).toBe(true);
      expect((await store.list()).sort()).toEqual(['id-1.jpg', 'id-2.jpg']);
      expect(Array.from((await store.read('id-1.jpg')) ?? [])).toEqual(Array.from(BYTES));
      expect(store.uriOf('id-1.jpg')).toContain('id-1.jpg');

      await store.remove('id-1.jpg');
      expect(await store.exists('id-1.jpg')).toBe(false);
      expect(await store.list()).toEqual(['id-2.jpg']);
    });

    it('T-PHOTO-005: reading or removing a missing file never throws', async () => {
      const store = factory.create();
      expect(await store.read('id-9.jpg')).toBeNull();
      await expect(store.remove('id-9.jpg')).resolves.toBeUndefined();
      expect(await store.exists('id-9.jpg')).toBe(false);
    });

    it('T-SEC-031: a name that is not a generated file name is refused before any file is touched', async () => {
      const store = factory.create();
      for (const bad of ['../id-1.jpg', 'a/b.jpg', 'id-1.png', '']) {
        await expect(store.write(bad, BYTES)).rejects.toMatchObject({ code: 'E_VALIDATION' });
        await expect(store.read(bad)).rejects.toMatchObject({ code: 'E_VALIDATION' });
        await expect(store.remove(bad)).rejects.toMatchObject({ code: 'E_VALIDATION' });
      }
      expect(await store.list()).toEqual([]);
    });

    it('T-PHOTO-006: removeAll deletes every photo file', async () => {
      const store = factory.create();
      await store.write('id-1.jpg', BYTES);
      await store.write('id-2.jpg', BYTES);
      await store.removeAll();
      expect(await store.list()).toEqual([]);
    });
  });
}
