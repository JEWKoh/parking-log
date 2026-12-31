/**
 * The name of the photo folder is written once, in src/shared/photo-folder.ts (F-FIX-02). Here the
 * constant is replaced by another value: the photos adapter and the config plugin must both follow it.
 */
jest.mock('@/shared/photo-folder', () => ({ PHOTO_FOLDER: 'moved-photos' }));
jest.mock('expo-file-system', () => {
  const uriOf = (part: unknown): string => (typeof part === 'string' ? part : String((part as { uri: string }).uri));
  class Directory {
    readonly uri: string;
    constructor(...parts: unknown[]) {
      this.uri = parts.map(uriOf).join('/');
    }
  }
  class File extends Directory {}
  return { Directory, File, Paths: { document: { uri: 'file:///documents' }, cache: { uri: 'file:///cache/' } } };
});
jest.mock('expo-image-picker', () => ({}), {});
jest.mock('expo-image-manipulator', () => ({ ImageManipulator: {}, SaveFormat: {} }), {});
jest.mock('expo-media-library/legacy', () => ({}), {});

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { photoDirectory } from '@/features/photos/adapters';

import { dataExtractionRulesXml } from '../../plugins/android-security';

const root = join(__dirname, '../..');

describe('one photo folder name', () => {
  it('T-FIX-003: the photo directory is built from PHOTO_FOLDER', () => {
    expect(photoDirectory()).toBe('file:///documents/moved-photos');
  });

  it('T-FIX-004: the device-transfer backup rule includes the folder named by PHOTO_FOLDER', () => {
    const xml = dataExtractionRulesXml();
    expect(xml).toContain('path="moved-photos"');
    expect(xml).not.toContain('path="photos"');
  });

  it('T-FIX-005: the name is written once, in a file with no imports, and the other files import it', () => {
    const constant = readFileSync(join(root, 'src/shared/photo-folder.ts'), 'utf8');
    expect(constant).not.toMatch(/^\s*import\s/m);
    expect(constant.match(/export const PHOTO_FOLDER = 'photos';/g)).toHaveLength(1);

    for (const file of ['src/features/photos/adapters.ts', 'plugins/android-security.ts']) {
      const source = readFileSync(join(root, file), 'utf8');
      expect({ file, imports: /from '[^']*photo-folder'/.test(source) }).toEqual({ file, imports: true });
      expect({ file, literal: /['"`]photos['"`]/.test(source) }).toEqual({ file, literal: false });
    }
  });
});
