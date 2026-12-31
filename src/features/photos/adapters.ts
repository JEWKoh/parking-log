/**
 * The only file of the photos module that imports Expo packages (NF-ARC-03). The rest of the
 * module sees the ports in gallery-port.ts and photo-store.ts. Nothing here logs a file name or a path.
 */
import { File, Directory, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { getPermissionsAsync, requestPermissionsAsync, saveToLibraryAsync } from 'expo-media-library/legacy';
import { Platform } from 'react-native';

import { PHOTO_MAX_SIDE, PHOTO_QUALITY } from '@/shared/constants';
import { PHOTO_FOLDER } from '@/shared/photo-folder';

import type { CameraPort, GalleryPort, ImageProcessor, PickedImage, TempFiles } from './gallery-port';
import type { FileOps } from './photo-store';

/** Names of the cache folders that the picker and the manipulator write temporary photos to. */
const TEMP_FOLDERS = ['ImagePicker', 'ImageManipulator'] as const;

/** Android 13 (API 33) and later save to the gallery without a storage permission. */
function needsSavePermission(): boolean {
  return !(Platform.OS === 'android' && Number(Platform.Version) > 32);
}

function urisOf(result: ImagePicker.ImagePickerResult): PickedImage[] {
  if (result.canceled) return [];
  return result.assets.map((asset) => ({ uri: asset.uri }));
}

/** The system photo picker and the write-only save to the gallery. Exactly two functions (NF-SEC-17). */
export function createGalleryPort(): GalleryPort {
  return {
    async pickPhotos(limit) {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: limit,
        exif: false,
        quality: 1,
      });
      return urisOf(result);
    },

    async savePhoto(uri) {
      try {
        if (needsSavePermission()) {
          const current = await getPermissionsAsync(true);
          if (!current.granted) {
            const asked = await requestPermissionsAsync(true);
            if (!asked.granted) return false;
          }
        }
        await saveToLibraryAsync(uri);
        return true;
      } catch {
        return false;
      }
    },
  };
}

/**
 * An empty file in the cache folder that exists only while the camera is open. Android returns one
 * held-back result for the camera and the picker without saying which, so the mark tells them apart.
 */
export interface CameraMark {
  set(): void;
  clear(): void;
  isSet(): boolean;
}

export function createCameraMark(): CameraMark {
  const file = () => new File(Paths.cache, 'camera-open');
  return {
    set() {
      try {
        file().create({ overwrite: true });
      } catch {
        // Without the mark a recovered photo is treated as chosen, so it is not saved twice.
      }
    },
    clear() {
      removeQuietly(file());
    },
    isSet() {
      try {
        return file().exists;
      } catch {
        return false;
      }
    },
  };
}

export function createCameraPort(mark: CameraMark = createCameraMark()): CameraPort {
  return {
    async takePhoto() {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) return { status: 'denied' };
      mark.set();
      try {
        const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], exif: false, quality: 1 });
        const [image] = urisOf(result);
        return image ? { status: 'taken', image } : { status: 'cancelled' };
      } finally {
        mark.clear();
      }
    },

    async recoverPending() {
      try {
        const pending = await ImagePicker.getPendingResultAsync();
        const taken = mark.isSet();
        mark.clear();
        const results = Array.isArray(pending) ? pending : pending ? [pending] : [];
        return results.flatMap((result) => ('assets' in result ? urisOf(result) : [])).map((image) => ({ ...image, taken }));
      } catch {
        mark.clear();
        return [];
      }
    },
  };
}

/** Decodes, fits within PHOTO_MAX_SIDE without enlarging, and re-encodes as JPEG. Metadata is not carried over. */
export function createImageProcessor(): ImageProcessor {
  return {
    async process(uri) {
      const context = ImageManipulator.manipulate(uri, { maxWidth: PHOTO_MAX_SIDE, maxHeight: PHOTO_MAX_SIDE });
      const image = await context.renderAsync();
      const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: PHOTO_QUALITY });
      const output = new File(saved.uri);
      try {
        return await output.bytes();
      } finally {
        removeQuietly(output);
      }
    },
  };
}

function removeQuietly(file: File | Directory): void {
  try {
    if (file.exists) file.delete();
  } catch {
    // A temporary file that stays is removed on the next start.
  }
}

/** Temporary files live in the cache folder. Only files inside it are ever deleted here. */
export function createTempFiles(): TempFiles {
  return {
    async discard(uri) {
      if (!uri.startsWith(Paths.cache.uri)) return;
      removeQuietly(new File(uri));
    },

    async clearLeftovers() {
      for (const name of TEMP_FOLDERS) removeQuietly(new Directory(Paths.cache, name));
    },
  };
}

/** The real file system for the file store, on the Expo file system. */
export function createExpoFileOps(): FileOps {
  return {
    async ensureDirectory(path) {
      new Directory(path).create({ intermediates: true, idempotent: true });
    },
    async write(path, bytes) {
      const file = new File(path);
      file.create({ overwrite: true, intermediates: true });
      await file.write(bytes);
    },
    async read(path) {
      return new File(path).bytes();
    },
    async exists(path) {
      return new File(path).exists;
    },
    async remove(path) {
      new File(path).delete();
    },
    async list(directory) {
      const folder = new Directory(directory);
      if (!folder.exists) return [];
      return folder.list().flatMap((entry) => (entry instanceof File ? [entry.name] : []));
    },
  };
}

/** The folder of the photo files: inside the app's own document folder, never shared storage. */
export function photoDirectory(): string {
  return new Directory(Paths.document, PHOTO_FOLDER).uri;
}
