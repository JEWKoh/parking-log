/** A temporary file made by the camera or the picker. */
export interface PickedImage {
  uri: string;
  /** False for a recovered result that did not come from the camera, so it is already in the gallery. */
  taken?: boolean;
}

/** Exactly two functions (NF-SEC-17). The app can add a photo to the gallery and nothing more. */
export interface GalleryPort {
  /** The system photo picker with the free slots as the limit. Resolves [] when cancelled. */
  pickPhotos(limit: number): Promise<PickedImage[]>;
  /** Saves one photo to the gallery. Resolves false when refused or failed, never throws. */
  savePhoto(uri: string): Promise<boolean>;
}

export type CameraResult =
  | { status: 'taken'; image: PickedImage }
  | { status: 'cancelled' }
  | { status: 'denied' };

export interface CameraPort {
  /** Asks for the camera permission and opens the camera only after it was granted. */
  takePhoto(): Promise<CameraResult>;
  /** Photos that Android returned after it closed the app while the camera or the photo picker was open. */
  recoverPending(): Promise<PickedImage[]>;
}

/** Decodes an image, fits it to PHOTO_MAX_SIDE without enlarging, and encodes JPEG at PHOTO_QUALITY. */
export interface ImageProcessor {
  /** Rejects when the image cannot be decoded. */
  process(uri: string): Promise<Uint8Array>;
}

export interface TempFiles {
  discard(uri: string): Promise<void>;
  /** Removes temporary photo files that an earlier run left behind. */
  clearLeftovers(): Promise<void>;
}
