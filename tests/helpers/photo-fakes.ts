/**
 * Test doubles for the Part 2 ports (see design.md of part-2-photos). All data is invented.
 * Each double records its calls so a test can prove what was and was not called.
 */
import type {
  CameraPort,
  CameraResult,
  FileOps,
  GalleryPort,
  ImageProcessor,
  PickedImage,
  TempFiles,
} from '@/features/photos';

/** A tiny JPEG: start marker, optional Exif segment with a GPS block, one scan marker, end marker. */
export function jpegBytes(options: { gps?: boolean; marker?: number } = {}): Uint8Array {
  const parts: number[] = [0xff, 0xd8];
  if (options.gps) {
    const payload = [...Buffer.from('Exif\0\0'), ...Buffer.from('GPSLatitudeRef N 1.2345 GPSLongitude 103.8')];
    const length = payload.length + 2;
    parts.push(0xff, 0xe1, length >> 8, length & 0xff, ...payload);
  }
  parts.push(0xff, 0xdb, 0x00, 0x04, options.marker ?? 7, 7, 0xff, 0xda, 0x00, 0x02, 1, 2, 3, 0xff, 0xd9);
  return Uint8Array.from(parts);
}

export function containsText(bytes: Uint8Array, text: string): boolean {
  return Buffer.from(bytes).includes(Buffer.from(text));
}

export interface FakeGallery extends GalleryPort {
  /** Every call, in order: "pickPhotos:<limit>" or "savePhoto:<uri>". */
  readonly calls: string[];
  /** What the next pickPhotos call returns. */
  picks: PickedImage[];
  /** Result of savePhoto. */
  saveResult: boolean | 'throw';
}

export function createFakeGallery(): FakeGallery {
  const gallery: FakeGallery = {
    calls: [],
    picks: [],
    saveResult: true,
    pickPhotos(limit) {
      gallery.calls.push(`pickPhotos:${limit}`);
      return Promise.resolve(gallery.picks.slice(0, limit));
    },
    savePhoto(uri) {
      gallery.calls.push(`savePhoto:${uri}`);
      if (gallery.saveResult === 'throw') return Promise.reject(new Error('gallery broke'));
      return Promise.resolve(gallery.saveResult);
    },
  };
  return gallery;
}

export interface FakeCamera extends CameraPort {
  readonly calls: string[];
  result: CameraResult;
  pending: PickedImage[];
}

export function createFakeCamera(): FakeCamera {
  const camera: FakeCamera = {
    calls: [],
    result: { status: 'taken', image: { uri: 'file:///cache/camera-1.jpg' } },
    pending: [],
    takePhoto() {
      camera.calls.push('takePhoto');
      return Promise.resolve(camera.result);
    },
    recoverPending() {
      camera.calls.push('recoverPending');
      const found = camera.pending;
      camera.pending = [];
      return Promise.resolve(found);
    },
  };
  return camera;
}

export interface FakeProcessor extends ImageProcessor {
  readonly calls: string[];
  /** Uris that cannot be decoded. */
  unreadable: Set<string>;
  output: Uint8Array;
}

export function createFakeProcessor(log?: string[]): FakeProcessor {
  const processor: FakeProcessor = {
    calls: [],
    unreadable: new Set(),
    output: jpegBytes(),
    process(uri) {
      processor.calls.push(uri);
      log?.push(`process:${uri}`);
      if (processor.unreadable.has(uri)) return Promise.reject(new Error('cannot decode'));
      return Promise.resolve(processor.output);
    },
  };
  return processor;
}

export interface FakeTemp extends TempFiles {
  readonly discarded: string[];
  leftoversCleared: number;
}

export function createFakeTemp(): FakeTemp {
  const temp: FakeTemp = {
    discarded: [],
    leftoversCleared: 0,
    discard(uri) {
      temp.discarded.push(uri);
      return Promise.resolve();
    },
    clearLeftovers() {
      temp.leftoversCleared += 1;
      return Promise.resolve();
    },
  };
  return temp;
}

export interface MemoryFileOps extends FileOps {
  /** Every file by path. */
  readonly files: Map<string, Uint8Array>;
  readonly directories: Set<string>;
}

/** A stand-in for the real file system: paths and bytes in a map. */
export function createMemoryFileOps(): MemoryFileOps {
  const files = new Map<string, Uint8Array>();
  const directories = new Set<string>();
  return {
    files,
    directories,
    ensureDirectory(path) {
      directories.add(path);
      return Promise.resolve();
    },
    write(path, bytes) {
      files.set(path, Uint8Array.from(bytes));
      return Promise.resolve();
    },
    read(path) {
      const found = files.get(path);
      return found ? Promise.resolve(Uint8Array.from(found)) : Promise.reject(new Error('missing'));
    },
    exists(path) {
      return Promise.resolve(files.has(path));
    },
    remove(path) {
      // Like the real file system, removing a missing file is an error. The store must absorb it.
      if (!files.delete(path)) return Promise.reject(new Error('missing'));
      return Promise.resolve();
    },
    list(directory) {
      const prefix = `${directory}/`;
      return Promise.resolve(
        [...files.keys()].filter((path) => path.startsWith(prefix)).map((path) => path.slice(prefix.length)),
      );
    },
  };
}
