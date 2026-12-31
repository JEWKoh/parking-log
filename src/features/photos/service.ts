import { PHOTO_DAYS } from '@/shared/constants';
import { addDays, toLocalDate } from '@/shared/date';
import { AppError } from '@/shared/errors';

import type { PickedImage } from './gallery-port';
import { stripMetadata } from './rules';
import type {
  CleanUpResult,
  NewPhoto,
  PhotoPickResult,
  PhotoService,
  PhotoServiceDeps,
} from './types';

const EMPTY: PhotoPickResult = { photos: [], cameraDenied: false, galleryNotSaved: false, leftOut: 0 };

export function createPhotoService({
  repository,
  store,
  gallery,
  camera,
  processor,
  temp,
  clock,
  newId,
}: PhotoServiceDeps): PhotoService {
  function requireSlot(freeSlots: number): void {
    if (freeSlots < 1) throw new AppError('E_PHOTO_LIMIT');
  }

  /** The gallery save never fails the photo. Returns true when the photo is in the gallery. */
  async function saveToGallery(uri: string): Promise<boolean> {
    try {
      return await gallery.savePhoto(uri);
    } catch {
      return false;
    }
  }

  async function discard(images: readonly PickedImage[]): Promise<void> {
    for (const image of images) await temp.discard(image.uri).catch(() => undefined);
  }

  /** Decodes, resizes and re-encodes one image, then removes any metadata that is left. */
  async function makePhoto(uri: string): Promise<NewPhoto> {
    let bytes: Uint8Array;
    try {
      bytes = await processor.process(uri);
    } catch {
      throw new AppError('E_IMAGE');
    }
    return { fileName: `${newId()}.jpg`, bytes: stripMetadata(bytes) };
  }

  /** Makes the photos for the first freeSlots images. Every temporary file is discarded at the end. */
  async function makePhotos(images: readonly PickedImage[], freeSlots: number): Promise<{ photos: NewPhoto[]; leftOut: number }> {
    const fit = images.slice(0, freeSlots);
    try {
      const photos: NewPhoto[] = [];
      for (const image of fit) photos.push(await makePhoto(image.uri));
      return { photos, leftOut: images.length - fit.length };
    } finally {
      await discard(images);
    }
  }

  /** A photo the user took: the original goes to the gallery first, then the app copy is made. */
  async function fromCamera(images: readonly PickedImage[], freeSlots: number): Promise<PhotoPickResult> {
    let galleryNotSaved = false;
    for (const image of images) {
      if (!(await saveToGallery(image.uri))) galleryNotSaved = true;
    }
    const { photos, leftOut } = await makePhotos(images, freeSlots);
    return { ...EMPTY, photos, galleryNotSaved, leftOut };
  }

  return {
    async takePhoto(freeSlots) {
      requireSlot(freeSlots);
      const result = await camera.takePhoto();
      if (result.status === 'denied') return { ...EMPTY, cameraDenied: true };
      if (result.status === 'cancelled') return { ...EMPTY };
      return fromCamera([result.image], freeSlots);
    },

    async choosePhotos(freeSlots) {
      requireSlot(freeSlots);
      const picked = await gallery.pickPhotos(freeSlots);
      const { photos, leftOut } = await makePhotos(picked, freeSlots);
      return { ...EMPTY, photos, leftOut };
    },

    async recoverPending(freeSlots) {
      const pending = await camera.recoverPending();
      if (pending.length === 0) return { ...EMPTY };
      return fromCamera(pending, Math.max(freeSlots, 0));
    },

    photosOf(parkingId) {
      return repository.listForParking(parkingId);
    },

    isAvailable(fileName) {
      return store.exists(fileName).catch(() => false);
    },

    uriOf(fileName) {
      return store.uriOf(fileName);
    },

    async cleanUp(): Promise<CleanUpResult> {
      const result: CleanUpResult = { expired: 0, orphans: 0 };
      await temp.clearLeftovers().catch(() => undefined);
      try {
        const expired = await repository.listExpired(addDays(toLocalDate(clock.now()), -PHOTO_DAYS));
        if (expired.length > 0) {
          await repository.deleteRows(expired.map((photo) => photo.fileName));
          result.expired = expired.length;
          for (const photo of expired) await store.remove(photo.fileName).catch(() => undefined);
        }
      } catch {
        // Clean-up is best effort. The next start tries again.
      }
      try {
        const used = new Set(await repository.fileNames());
        for (const fileName of await store.list()) {
          if (used.has(fileName)) continue;
          await store.remove(fileName);
          result.orphans += 1;
        }
      } catch {
        // Same as above.
      }
      return result;
    },
  };
}
