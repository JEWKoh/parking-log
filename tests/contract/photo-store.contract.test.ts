import { createFilePhotoStore } from '@/features/photos';

import { createMemoryFileOps } from '../helpers/photo-fakes';
import { photoStoreFactories } from './photo-harness';
import { runPhotoStoreContract } from './photo-store.contract';

describe('photo store contract suites', () => {
  it('T-PHOTO-007: the suite runs on the file store and on the fake', () => {
    expect(photoStoreFactories.map((f) => f.name)).toEqual(['file', 'fake']);
  });

  it('T-PHOTO-008: the file store keeps photos in its own folder and creates it once', async () => {
    const fs = createMemoryFileOps();
    const store = createFilePhotoStore({ fs, directory: '/documents/photos' });
    await store.write('id-1.jpg', Uint8Array.from([1]));
    await store.write('id-2.jpg', Uint8Array.from([2]));
    expect([...fs.files.keys()].sort()).toEqual(['/documents/photos/id-1.jpg', '/documents/photos/id-2.jpg']);
    expect(fs.directories.has('/documents/photos')).toBe(true);
    fs.files.set('/documents/other.txt', Uint8Array.from([3]));
    await store.removeAll();
    expect([...fs.files.keys()]).toEqual(['/documents/other.txt']);
  });
});

for (const factory of photoStoreFactories) runPhotoStoreContract(factory);
