import type { PhotoStore } from './photo-store';
import { requirePhotoFileName } from './rules';

/** An in-memory PhotoStore that follows the same rules as the file store. */
export function createFakePhotoStore(): PhotoStore {
  const files = new Map<string, Uint8Array>();
  return {
    async write(fileName, bytes) {
      files.set(requirePhotoFileName(fileName), Uint8Array.from(bytes));
    },
    async read(fileName) {
      const found = files.get(requirePhotoFileName(fileName));
      return found ? Uint8Array.from(found) : null;
    },
    async exists(fileName) {
      return files.has(requirePhotoFileName(fileName));
    },
    async remove(fileName) {
      files.delete(requirePhotoFileName(fileName));
    },
    async list() {
      return [...files.keys()];
    },
    async removeAll() {
      files.clear();
    },
    uriOf(fileName) {
      return `memory://photos/${requirePhotoFileName(fileName)}`;
    },
  };
}
