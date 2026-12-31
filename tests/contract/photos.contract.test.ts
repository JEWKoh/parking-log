import { photoHarnessFactories } from './photo-harness';
import { runPhotoRepositoryContract } from './photos.contract';

describe('photo repository contract suites', () => {
  it('T-PHOTO-016: the photo contract suite runs on SQLite and on the fake', () => {
    expect(photoHarnessFactories.map((f) => f.name)).toEqual(['sqlite', 'fake']);
  });
});

for (const factory of photoHarnessFactories) runPhotoRepositoryContract(factory);
