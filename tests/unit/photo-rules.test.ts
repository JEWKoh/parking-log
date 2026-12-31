import { fitWithin, isPhotoExpired, isPhotoFileName, stripMetadata } from '@/features/photos';
import { MAX_PHOTOS, PHOTO_DAYS, PHOTO_MAX_SIDE, PHOTO_QUALITY } from '@/shared/constants';
import { addDays } from '@/shared/date';

import { containsText, jpegBytes } from '../helpers/photo-fakes';

const TODAY = '2026-06-15';

describe('photo constants and rules', () => {
  it('T-PHOTO-001: the constants match the spec', () => {
    expect([MAX_PHOTOS, PHOTO_DAYS, PHOTO_MAX_SIDE, PHOTO_QUALITY]).toEqual([3, 30, 1600, 0.7]);
  });

  it('T-PHOTO-002: the longest side is at most 1600 and a small photo is never enlarged', () => {
    expect(fitWithin(4000, 3000)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(3000, 4000)).toEqual({ width: 1200, height: 1600 });
    expect(fitWithin(1600, 900)).toEqual({ width: 1600, height: 900 });
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
    expect(fitWithin(1601, 1)).toEqual({ width: 1600, height: 1 });
  });

  it('T-PHOTO-003: a photo added 30 days ago is kept and one added 31 days ago is expired', () => {
    expect(isPhotoExpired(TODAY, TODAY)).toBe(false);
    expect(isPhotoExpired(addDays(TODAY, -PHOTO_DAYS), TODAY)).toBe(false);
    expect(isPhotoExpired(addDays(TODAY, -(PHOTO_DAYS + 1)), TODAY)).toBe(true);
    expect(isPhotoExpired('2025-12-31', '2026-01-30')).toBe(false);
    expect(isPhotoExpired('2025-12-30', '2026-01-30')).toBe(true);
  });

  it('T-SEC-028: stripMetadata removes the Exif segment with GPS and keeps the picture data', () => {
    const withGps = jpegBytes({ gps: true });
    expect(containsText(withGps, 'GPSLatitudeRef')).toBe(true);

    const clean = stripMetadata(withGps);
    expect(containsText(clean, 'GPS')).toBe(false);
    expect(containsText(clean, 'Exif')).toBe(false);
    expect(Array.from(clean.slice(0, 2))).toEqual([0xff, 0xd8]);
    expect(Array.from(clean.slice(-2))).toEqual([0xff, 0xd9]);
    expect(Array.from(stripMetadata(jpegBytes()))).toEqual(Array.from(jpegBytes()));
  });

  it('T-SEC-029: stripMetadata refuses bytes that are not a JPEG with E_IMAGE', () => {
    expect(() => stripMetadata(Uint8Array.from([1, 2, 3, 4]))).toThrow(expect.objectContaining({ code: 'E_IMAGE' }));
    expect(() => stripMetadata(new Uint8Array())).toThrow(expect.objectContaining({ code: 'E_IMAGE' }));
  });

  it('T-SEC-030: only generated names ending in .jpg are file names', () => {
    expect(isPhotoFileName('id-1.jpg')).toBe(true);
    expect(isPhotoFileName('3f2a9c1e-7b44-4c1d-9e0a-5d6f1a2b3c4d.jpg')).toBe(true);
    for (const bad of ['', '.jpg', '../id-1.jpg', 'a/b.jpg', 'a\\b.jpg', 'id-1.png', 'id 1.jpg', 'id-1.jpg/', `${'a'.repeat(80)}.jpg`]) {
      expect({ bad, ok: isPhotoFileName(bad) }).toEqual({ bad, ok: false });
    }
  });
});
