import type { Clock, IdGenerator } from '@/shared/types';

import type { CameraPort, GalleryPort, ImageProcessor, TempFiles } from './gallery-port';
import type { PhotoStore } from './photo-store';

/** A saved photo row. The file is named by fileName in the photo store. */
export interface ParkingPhoto {
  parkingId: string;
  /** 1 to 3, in display order. */
  position: number;
  fileName: string;
  /** Local calendar date, YYYY-MM-DD. */
  addedOn: string;
}

/** A photo that is ready to be saved: processed bytes that stay in memory until Save. */
export interface NewPhoto {
  fileName: string;
  bytes: Uint8Array;
}

/** What the repository writes for a new photo. */
export interface PhotoRowInput {
  fileName: string;
  addedOn: string;
}

/** The photo changes of one save. */
export interface PhotoChanges {
  add: readonly NewPhoto[];
  /** File names of saved photos to remove. */
  remove: readonly string[];
}

export interface RowChanges {
  add: readonly PhotoRowInput[];
  remove: readonly string[];
}

export interface PhotoSummary {
  parkingId: string;
  count: number;
  firstFileName: string;
}

/** Reads and clears photo rows. Writes together with a parking go through the parking repository. */
export interface PhotoRepository {
  listForParking(parkingId: string): Promise<ParkingPhoto[]>;
  summaryByParking(): Promise<PhotoSummary[]>;
  /** Photos added before the cutoff date, never the photos of the most recent parking. */
  listExpired(cutoff: string): Promise<ParkingPhoto[]>;
  /** Deletes the rows with these file names and keeps the positions of the rest at 1, 2, 3. */
  deleteRows(fileNames: readonly string[]): Promise<void>;
  /** Every file name that a row uses. */
  fileNames(): Promise<string[]>;
}

export interface PhotoPickResult {
  photos: NewPhoto[];
  /** True when the camera permission was refused. */
  cameraDenied: boolean;
  /** True when a taken photo could not be saved to the gallery. */
  galleryNotSaved: boolean;
  /** Photos that were picked but did not fit in the free slots. */
  leftOut: number;
}

export interface CleanUpResult {
  expired: number;
  orphans: number;
}

/** Throws AppError: E_PHOTO_LIMIT when no slot is free, E_IMAGE when an image cannot be used. */
export interface PhotoService {
  takePhoto(freeSlots: number): Promise<PhotoPickResult>;
  choosePhotos(freeSlots: number): Promise<PhotoPickResult>;
  recoverPending(freeSlots: number): Promise<PhotoPickResult>;
  photosOf(parkingId: string): Promise<ParkingPhoto[]>;
  isAvailable(fileName: string): Promise<boolean>;
  uriOf(fileName: string): string;
  cleanUp(): Promise<CleanUpResult>;
}

export interface PhotoServiceDeps {
  repository: PhotoRepository;
  store: PhotoStore;
  gallery: GalleryPort;
  camera: CameraPort;
  processor: ImageProcessor;
  temp: TempFiles;
  clock: Clock;
  newId: IdGenerator;
}
