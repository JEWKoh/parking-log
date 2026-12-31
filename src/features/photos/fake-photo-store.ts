import { AppError } from '@/shared/errors';

import type { PhotoStore } from './photo-store';
import { isPhotoFileName } from './rules';

function checked(fileName: string): string {
  if (!isPhotoFileName(fileName)) throw new AppError('E_VALIDATION');
  return fileName;
}

/** An in-memory PhotoStore that follows the same rules as the file store. */
export function createFakePhotoStore(): PhotoStore {
  const files = new Map<string, Uint8Array>();
  return {
    async write(fileName, bytes) {
      files.set(checked(fileName), Uint8Array.from(bytes));
    },
    async read(fileName) {
      const found = files.get(checked(fileName));
      return found ? Uint8Array.from(found) : null;
    },
    async exists(fileName) {
      return files.has(checked(fileName));
    },
    async remove(fileName) {
      files.delete(checked(fileName));
    },
    async list() {
      return [...files.keys()];
    },
    async removeAll() {
      files.clear();
    },
    uriOf(fileName) {
      return `memory://photos/${checked(fileName)}`;
    },
  };
}
