import { PHOTO_DAYS, PHOTO_MAX_SIDE } from '@/shared/constants';
import { addDays } from '@/shared/date';
import { AppError } from '@/shared/errors';

/** Longest side at most PHOTO_MAX_SIDE, same shape, never enlarged. */
export function fitWithin(width: number, height: number): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= PHOTO_MAX_SIDE) return { width, height };
  const scale = PHOTO_MAX_SIDE / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** A photo added on `addedOn` is kept through day PHOTO_DAYS and expired from the day after. */
export function isPhotoExpired(addedOn: string, today: string): boolean {
  return addedOn < addDays(today, -PHOTO_DAYS);
}

const FILE_NAME = /^[A-Za-z0-9_-]{1,64}\.jpg$/;

/** True for a name the app generated: letters, digits, "-" and "_" (at most 64), then ".jpg". */
export function isPhotoFileName(name: string): boolean {
  return FILE_NAME.test(name);
}

/** Returns the name, or throws E_VALIDATION when the app did not generate it (NF-SEC-19). */
export function requirePhotoFileName(name: string): string {
  if (!isPhotoFileName(name)) throw new AppError('E_VALIDATION');
  return name;
}

const MARKER_PREFIX = 0xff;
const START = 0xd8;
const END = 0xd9;
const SCAN = 0xda;
const NO_LENGTH = (marker: number) => marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7);
/** APP0 (JFIF) is kept. APP1 to APP15 (Exif, XMP, ICC, and so on) and comments are removed. */
const REMOVED = (marker: number) => (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe;

function notAnImage(): AppError {
  return new AppError('E_IMAGE');
}

/**
 * Removes every metadata segment (Exif, XMP, comments, and the other APPn segments) from JPEG
 * bytes and keeps the picture data. Throws E_IMAGE when the bytes are not a JPEG.
 */
export function stripMetadata(bytes: Uint8Array): Uint8Array {
  if (bytes.length < 4 || bytes[0] !== MARKER_PREFIX || bytes[1] !== START) throw notAnImage();
  const out: number[] = [MARKER_PREFIX, START];
  let i = 2;
  while (i < bytes.length) {
    if (bytes[i] !== MARKER_PREFIX) throw notAnImage();
    while (bytes[i + 1] === MARKER_PREFIX) i += 1;
    const marker = bytes[i + 1];
    if (marker === undefined) throw notAnImage();
    if (marker === END) {
      out.push(MARKER_PREFIX, END);
      return Uint8Array.from(out);
    }
    if (NO_LENGTH(marker)) {
      out.push(MARKER_PREFIX, marker);
      i += 2;
      continue;
    }
    if (i + 3 >= bytes.length) throw notAnImage();
    const length = (bytes[i + 2]! << 8) | bytes[i + 3]!;
    if (length < 2 || i + 2 + length > bytes.length) throw notAnImage();
    if (marker === SCAN) {
      // The scan header is followed by entropy-coded data up to the end marker. Copy the rest.
      for (let j = i; j < bytes.length; j += 1) out.push(bytes[j]!);
      return Uint8Array.from(out);
    }
    if (!REMOVED(marker)) {
      for (let j = i; j < i + 2 + length; j += 1) out.push(bytes[j]!);
    }
    i += 2 + length;
  }
  throw notAnImage();
}

const CHUNK = 0x8000;

/** A data address that shows JPEG bytes in an Image, so a photo not yet saved has a preview without a file. */
export function toJpegDataUri(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return `data:image/jpeg;base64,${btoa(binary)}`;
}
