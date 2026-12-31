import { AppError } from '@/shared/errors';

import type { FileOps, PhotoStore } from './photo-store';
import { isPhotoFileName } from './rules';

export interface FilePhotoStoreOptions {
  fs: FileOps;
  /** The photo folder inside the app's own document folder. Never shared storage. */
  directory: string;
}

function checked(fileName: string): string {
  if (!isPhotoFileName(fileName)) throw new AppError('E_VALIDATION');
  return fileName;
}

/** A PhotoStore on a file system. Every name is checked before a file is touched. */
export function createFilePhotoStore({ fs, directory }: FilePhotoStoreOptions): PhotoStore {
  const base = directory.replace(/\/+$/, '');
  const pathOf = (fileName: string) => `${base}/${fileName}`;
  let ready: Promise<void> | null = null;

  function ensure(): Promise<void> {
    ready ??= fs.ensureDirectory(base).catch((error: unknown) => {
      ready = null;
      throw error;
    });
    return ready;
  }

  async function removeFile(fileName: string): Promise<void> {
    try {
      await fs.remove(pathOf(fileName));
    } catch {
      // A missing file is not an error. A file that is still there is reported to the caller.
      if (await fs.exists(pathOf(fileName))) throw new Error('The photo file could not be removed.');
    }
  }

  async function names(): Promise<string[]> {
    return (await fs.list(base)).filter(isPhotoFileName);
  }

  return {
    async write(fileName, bytes) {
      checked(fileName);
      await ensure();
      await fs.write(pathOf(fileName), bytes);
    },

    async read(fileName) {
      checked(fileName);
      if (!(await fs.exists(pathOf(fileName)))) return null;
      try {
        return await fs.read(pathOf(fileName));
      } catch {
        return null;
      }
    },

    async exists(fileName) {
      checked(fileName);
      return fs.exists(pathOf(fileName));
    },

    async remove(fileName) {
      checked(fileName);
      await removeFile(fileName);
    },

    list: names,

    async removeAll() {
      let failed = false;
      for (const fileName of await names()) {
        try {
          await removeFile(fileName);
        } catch {
          failed = true;
        }
      }
      if (failed) throw new Error('Some photo files could not be removed.');
    },

    uriOf(fileName) {
      return pathOf(checked(fileName));
    },
  };
}
