import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { lintCases } from './helpers';

jest.setTimeout(120_000);

const ADAPTER = 'src/features/photos/adapters.ts';
const FORBIDDEN = [
  'createAssetAsync',
  'deleteAssetsAsync',
  'createAlbumAsync',
  'addAssetsToAlbumAsync',
  'removeAssetsFromAlbumAsync',
  'deleteAlbumsAsync',
  'getAssetsAsync',
  'getAlbumsAsync',
  'getAssetInfoAsync',
  'getMomentsAsync',
  'migrateAlbumIfNeededAsync',
];

function importFrom(names: string[], source = 'expo-media-library/legacy'): string {
  return `import { ${names.join(', ')} } from '${source}';\nexport const used = [${names.join(', ')}];\n`;
}

describe('photo lint rules', () => {
  it('T-SEC-034: expo-media-library passes only in the photos adapter and fails everywhere else in src', () => {
    const code = importFrom(['saveToLibraryAsync']);
    const results = lintCases([
      { code, path: ADAPTER },
      { code, path: 'src/features/photos/service.ts' },
      { code, path: 'src/features/parking/service.ts' },
      { code, path: 'src/screens/parking-form.tsx' },
      { code, path: 'src/shared/gallery.ts' },
      { code: importFrom(['saveToLibraryAsync'], 'expo-media-library'), path: 'src/features/photos/gallery.ts' },
    ]);
    expect(results[0]).toEqual([]);
    for (const bad of results.slice(1)) expect(bad).not.toEqual([]);
  });

  it('T-SEC-035: in the adapter only saveToLibraryAsync and the write-only permission functions may be imported', () => {
    const results = lintCases([
      { code: importFrom(['saveToLibraryAsync', 'requestPermissionsAsync', 'getPermissionsAsync']), path: ADAPTER },
      ...FORBIDDEN.map((name) => ({ code: importFrom([name]), path: ADAPTER })),
      { code: "import * as MediaLibrary from 'expo-media-library/legacy';\nexport const used = MediaLibrary;\n", path: ADAPTER },
      { code: "import MediaLibrary from 'expo-media-library/legacy';\nexport const used = MediaLibrary;\n", path: ADAPTER },
    ]);
    expect(results[0]).toEqual([]);
    results.slice(1).forEach((bad, index) => expect({ index, errors: bad.length > 0 }).toEqual({ index, errors: true }));
  });

  it('T-SEC-036: no source file in src mentions a delete, album, edit or list function of the media library', () => {
    const files: string[] = [];
    const walk = (dir: string): void => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) walk(path);
        else if (/\.[jt]sx?$/.test(name)) files.push(path);
      }
    };
    walk(join(__dirname, '..', '..', 'src'));
    expect(files.length).toBeGreaterThan(20);
    const hits = files.filter((file) => {
      const text = readFileSync(file, 'utf8');
      return FORBIDDEN.some((name) => new RegExp(`\\b${name}\\b`).test(text));
    });
    expect(hits).toEqual([]);
  });

  it('T-ARC-005: Expo packages are allowed in the photos adapter and fail in the photo service, store and rules', () => {
    const code = "import * as ImagePicker from 'expo-image-picker';\nexport const picker = ImagePicker;\n";
    const results = lintCases([
      { code, path: ADAPTER },
      { code, path: 'src/features/photos/service.ts' },
      { code, path: 'src/features/photos/rules.ts' },
      { code, path: 'src/features/photos/file-photo-store.ts' },
      { code: "import * as FileSystem from 'expo-file-system';\nexport const fs = FileSystem;\n", path: 'src/features/photos/service.ts' },
    ]);
    expect(results[0]).toEqual([]);
    for (const bad of results.slice(1)) expect(bad).not.toEqual([]);
  });
});
