import { useCallback, useEffect, useRef, useState } from 'react';

import { MAX_PHOTOS } from '@/shared/constants';
import { AppError, messageForError } from '@/shared/errors';

import { toJpegDataUri } from './rules';
import type { NewPhoto, ParkingPhoto, PhotoChanges, PhotoPickResult, PhotoService } from './types';

export interface PhotoDraftItem {
  /** Stable for the life of the form. */
  key: string;
  fileName: string;
  /** What an Image can show, or null while the file is checked or when it is missing. */
  uri: string | null;
  /** False when the file of a saved photo is gone (a restored database). */
  available: boolean;
  /** True while the photo only exists in memory until Save. */
  isNew: boolean;
}

export interface PhotoNotice {
  kind: 'camera-denied' | 'error' | 'gallery-not-saved';
  message: string;
}

export interface PhotoDraft {
  items: readonly PhotoDraftItem[];
  /** Notices to show beside the slots. */
  notices: readonly PhotoNotice[];
  busy: boolean;
  /** True when Save has photo changes to write. */
  dirty: boolean;
  take(): void;
  choose(): void;
  /** Removes a photo from the form. A saved photo is deleted only on Save. */
  remove(key: string): void;
  /** What to pass to the parking service. */
  changes(): PhotoChanges;
}

export const CAMERA_DENIED_MESSAGE = 'Camera access is off. You can still choose a photo from your library.';
export const GALLERY_NOT_SAVED_MESSAGE = 'Added here, but not saved to your gallery';

interface Entry extends PhotoDraftItem {
  bytes?: Uint8Array;
}

/**
 * The photo changes of one form: the saved photos of the parking, the new photos that stay in
 * memory until Save, and the saved photos that were removed. Nothing is written until Save.
 */
export function usePhotoDraft(photos: PhotoService, parkingId: string | null): PhotoDraft {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  const [notices, setNotices] = useState<PhotoNotice[]>([]);
  const [busy, setBusy] = useState(false);
  const counter = useRef(0);
  const current = useRef<Entry[]>([]);
  const recovered = useRef(false);
  const [loaded, setLoaded] = useState(parkingId === null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const nextKey = () => {
    counter.current += 1;
    return `photo-${counter.current}`;
  };

  const update = useCallback((next: Entry[]) => {
    current.current = next;
    setEntries(next);
  }, []);

  // Load the saved photos and check which files are still there.
  useEffect(() => {
    if (parkingId === null) return;
    let live = true;
    void (async () => {
      let saved: ParkingPhoto[] = [];
      try {
        saved = await photos.photosOf(parkingId);
      } catch {
        if (live) setLoaded(true);
        return;
      }
      const items: Entry[] = [];
      for (const photo of saved) {
        const available = await photos.isAvailable(photo.fileName);
        items.push({
          key: nextKey(),
          fileName: photo.fileName,
          uri: available ? photos.uriOf(photo.fileName) : null,
          available,
          isNew: false,
        });
      }
      if (live) {
        update([...items, ...current.current.filter((entry) => entry.isNew)]);
        setLoaded(true);
      }
    })();
    return () => {
      live = false;
    };
  }, [photos, parkingId, update]);

  const free = () => MAX_PHOTOS - current.current.length;

  const accept = useCallback(
    (result: PhotoPickResult) => {
      const added: Entry[] = result.photos.map((photo: NewPhoto) => ({
        key: nextKey(),
        fileName: photo.fileName,
        uri: toJpegDataUri(photo.bytes),
        available: true,
        isNew: true,
        bytes: photo.bytes,
      }));
      update([...current.current, ...added]);
      const next: PhotoNotice[] = [];
      if (result.cameraDenied) next.push({ kind: 'camera-denied', message: CAMERA_DENIED_MESSAGE });
      if (result.leftOut > 0) next.push({ kind: 'error', message: messageForError(new AppError('E_PHOTO_LIMIT')) });
      if (result.galleryNotSaved) next.push({ kind: 'gallery-not-saved', message: GALLERY_NOT_SAVED_MESSAGE });
      setNotices(next);
    },
    [update],
  );

  const run = useCallback(
    async (work: () => Promise<PhotoPickResult>) => {
      setBusy(true);
      setNotices([]);
      try {
        accept(await work());
      } catch (error) {
        setNotices([{ kind: 'error', message: messageForError(error) }]);
      } finally {
        setBusy(false);
      }
    },
    [accept],
  );

  // A photo that Android kept back while the camera was open is attached once, when the form opens.
  useEffect(() => {
    if (recovered.current || !loaded) return;
    recovered.current = true;
    // Quiet unless something was found: no busy state and no cleared notices for an empty answer.
    photos.recoverPending(free()).then(
      (result) => {
        if (mounted.current && result.photos.length > 0) accept(result);
      },
      (error: unknown) => {
        if (mounted.current) setNotices([{ kind: 'error', message: messageForError(error) }]);
      },
    );
  }, [photos, accept, loaded]);

  return {
    items: entries,
    notices,
    busy,
    dirty: removed.length > 0 || entries.some((entry) => entry.isNew),
    take() {
      void run(() => photos.takePhoto(free()));
    },
    choose() {
      void run(() => photos.choosePhotos(free()));
    },
    remove(key) {
      const entry = current.current.find((candidate) => candidate.key === key);
      if (!entry) return;
      if (!entry.isNew) setRemoved((names) => [...names, entry.fileName]);
      update(current.current.filter((candidate) => candidate.key !== key));
    },
    changes() {
      return {
        add: entries.flatMap((entry) => (entry.bytes ? [{ fileName: entry.fileName, bytes: entry.bytes }] : [])),
        remove: removed,
      };
    },
  };
}
