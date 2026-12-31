# Part 2 design: photos

Contracts, limits, constants, SQL and security rules live in SPEC.md (sections 4, 5.2, 6.1, 10.2). This file does not redefine them. Part 2 adds `src/features/photos`, one migration, a photo section on the form and photo changes in the parking service.

## 1. Purpose and boundaries

| Module | Owns | Never does |
|---|---|---|
| src/features/photos | Photo rules, photo store (file and fake), photo repository (SQLite and fake), ports (gallery, camera, image processor, temporary files), the photo service, the Expo adapters, hooks | Read buildings or zones, write a parking row on its own |
| src/features/parking | Saving a parking together with its photo changes (files first, then one transaction) | Call Expo, the gallery or the camera |
| src/shared/db | Migration 2 | Business rules |
| src/screens | Photo section, photo viewer, thumbnails | SQL, file paths, Expo media code |

`adapters.ts` is the only file of the photos module that imports an Expo package (NF-ARC-03). Only that file may import `expo-media-library` (NF-SEC-18).

## 2. Files of the photos module

| File | Content |
|---|---|
| types.ts | `ParkingPhoto`, `NewPhoto`, `PhotoRow`, `PhotoSummary`, `PhotoRepository`, `PhotoService`, `PhotoPickResult`, `CleanUpResult` |
| rules.ts | `fitWithin`, `isPhotoExpired`, `isPhotoFileName`, `stripMetadata` (pure, no Expo) |
| rows.ts | `parsePhotoRow` (strict parser of a database row) |
| photo-store.ts | `PhotoStore` and `FileOps` interfaces |
| file-photo-store.ts | `createFilePhotoStore({ fs, directory })` on a `FileOps` |
| fake-photo-store.ts | `createFakePhotoStore()` in memory |
| gallery-port.ts | `GalleryPort`, `CameraPort`, `ImageProcessor`, `TempFiles` interfaces |
| sqlite-repository.ts, fake-repository.ts | `createSqlitePhotoRepository(databases)`, `createFakePhotoRepository(data)` |
| service.ts | `createPhotoService(deps)` |
| adapters.ts | `createGalleryPort()`, `createCameraPort()`, `createImageProcessor()`, `createTempFiles()`, `createExpoFileOps()` on Expo packages |
| hooks.ts | `usePhotoDraft` for the form (attached, removed and new photos) |
| index.ts | The public names above |

Nothing outside `adapters.ts` imports Expo. The new packages are `expo-image-picker`, `expo-media-library`, `expo-image-manipulator` and `expo-file-system` (reasons in DECISIONS.md D-33).

## 3. Ports

```ts
interface PickedImage { uri: string; taken?: boolean }       // a temporary file of the camera or the picker; taken false marks a recovered picker photo
interface GalleryPort {                                     // exactly two functions (NF-SEC-17)
  pickPhotos(limit: number): Promise<PickedImage[]>;        // system photo picker, selectionLimit = limit, [] when cancelled
  savePhoto(uri: string): Promise<boolean>;                 // saveToLibraryAsync only; false when refused or failed, never throws
}
type CameraResult = { status: 'taken'; image: PickedImage } | { status: 'cancelled' } | { status: 'denied' };
interface CameraPort {
  takePhoto(): Promise<CameraResult>;                       // asks camera permission, opens the camera only after a grant
  recoverPending(): Promise<PickedImage[]>;                 // ImagePicker.getPendingResultAsync, photos only; taken is false when the camera-open mark was not set
}
interface CameraMark {                                      // an empty cache file named camera-open, there only while the camera is open (F-PHOTO-13 R4)
  set(): void;                                              // before the camera opens
  clear(): void;                                            // when the camera closes, and whenever a held-back result was read, also when reading throws
  isSet(): boolean;                                         // false for a held-back result of the picker
}
interface ImageProcessor { process(uri: string): Promise<Uint8Array> }  // decode, resize longest side <= 1600 (never enlarge), JPEG 0.7; rejects when it cannot decode
interface TempFiles { discard(uri: string): Promise<void>; clearLeftovers(): Promise<void> }
interface PhotoStore {                                      // contract suite: file store and fake
  write(fileName: string, bytes: Uint8Array): Promise<void>;
  read(fileName: string): Promise<Uint8Array | null>;       // null when missing
  exists(fileName: string): Promise<boolean>;
  remove(fileName: string): Promise<void>;                  // a missing file is not an error
  list(): Promise<string[]>;
  removeAll(): Promise<void>;
  uriOf(fileName: string): string;
}
interface FileOps { ensureDirectory; write; read; exists; remove; list }   // the file system seen by the file store; tests use a stand-in
```

A name that is not `isPhotoFileName` (generated id plus `.jpg`, at most 64 characters before the extension, no path characters) makes every `PhotoStore` function reject with E_VALIDATION before any file is touched (NF-SEC-19).

## 4. Services

`PhotoService` (deps: repository, store, gallery, camera, processor, temp, clock, newId):

| Function | Behaviour |
|---|---|
| `takePhoto(freeSlots)` | E_PHOTO_LIMIT when no place is free (camera not opened). Camera denied: `cameraDenied`. Taken: `gallery.savePhoto(uri)` first (once), then `processor.process(uri)`, `stripMetadata`, `temp.discard(uri)` |
| `choosePhotos(freeSlots)` | E_PHOTO_LIMIT when no place is free. `gallery.pickPhotos(freeSlots)`; extra photos beyond the free places are dropped and counted in `leftOut`; each is processed; not saved to the gallery |
| `recoverPending(freeSlots)` | `camera.recoverPending()`; a photo with the camera-open mark is handled like a taken photo (saved to the gallery once); a picker photo is attached and not saved (F-PHOTO-13 R4) |
| `photosOf(parkingId)`, `isAvailable(fileName)`, `uriOf(fileName)` | Rows in position order; file present; display address |
| `cleanUp()` | See section 6. Returns `{ expired, orphans }` |
| `removeAllFiles()` | `store.removeAll()` for delete all my data |

A result is `{ photos: NewPhoto[], cameraDenied, galleryNotSaved, leftOut }`. `NewPhoto` is `{ fileName, bytes }` where `fileName` is `newId() + ".jpg"`. An unreadable image (processor rejects, or the result is not a JPEG) throws E_IMAGE after every temporary file of that call was discarded. One bad image refuses the whole choice. No new photo is written to the store here: bytes stay in memory in the form until Save (F-PHOTO-10 R4), so leaving the form leaves no file and the form shows a preview from the bytes.

`ParkingService` changes (deps add `photos: PhotoRepository` and `photoStore: PhotoStore`):

- `createParking(input, changes?)` and `updateParking(id, input, changes?)` take `changes = { add: NewPhoto[], remove: string[] }`. Check order: Part 1 checks first, then the photo count (existing minus removed plus added must be at most MAX_PHOTOS, else E_PHOTO_LIMIT), then the write.
- Write: new files first (`store.write`), then `repository.insert(parking, rows)` or `repository.update(parking, { add, remove })` in one transaction with `addedOn` = today. On any failure every new file is removed and the error is passed on; the old record, rows and files stay.
- After a successful update the files of removed photos are removed (database first, then file). A file that cannot be removed does not fail the save.
- `deleteParking(id)`: read the file names, delete the parking (rows go by cascade), then remove the files, ignoring failures.
- `listParkings()` items gain `photoCount` and `firstPhoto` (file name or null) from `PhotoRepository.summaryByParking()`.
- Repository contract: `ParkingRepository.insert(parking, photos?)` and `update(parking, changes?)` keep positions 1..n in order. `PhotoRepository`: `listForParking`, `summaryByParking`, `listExpired(cutoff)` (added before the cutoff, never photos of the most recent parking), `deleteRows(fileNames)`, `fileNames()`.

## 5. Gallery handling

The gallery is touched in two ways only: the system picker (choose) and `saveToLibraryAsync` (save). Save permission is asked write-only (`requestPermissionsAsync(true)`) and only when a photo is taken and the permission is missing. Android 12L and older need `WRITE_EXTERNAL_STORAGE` up to SDK 32 for this (SPEC 6.1). Removing, expiring and deleting call nothing on the gallery or the camera (F-PHOTO-07).

## 6. Clean-up

`cleanUp()` runs once, after the home screen has shown its first list (the list screen calls it in an effect after its first load; the first screen is never delayed). It does, in this order, and ignores each failure:

1. `temp.clearLeftovers()`.
2. Expired rows: `repository.listExpired(addDays(today, -PHOTO_DAYS))`; delete the rows, then the files. Day 30 is kept, day 31 is deleted. The photos of the most recent parking (newest `parked_on`, then newest `created_at`) are never listed.
3. Orphans: every file in `store.list()` that no row names is removed.

No timer, no background task. A restored database with no photo files lists its rows and shows each photo as "Photo not available".

## 7. Errors (added to Part 1)

| Code | When | Safe message |
|---|---|---|
| E_IMAGE | A picked or taken image cannot be decoded, or the result is not a JPEG | "That photo could not be used. Please choose another." |
| E_PHOTO_LIMIT | More than 3 photos, or a photo is added with no free place | "A parking can hold up to 3 photos." |

## 8. Trust boundaries

- A picked or taken image is untrusted: it is decoded and re-encoded, the result must be a JPEG, and `stripMetadata` removes every Exif, XMP and similar segment before the bytes are kept (NF-SEC-14).
- A file name is generated by the app and checked everywhere it is used: the store, the row parser, the route (NF-SEC-19). A route parameter never names a photo file.
- Temporary files are deleted after the app copy is made and on open (NF-SEC-15).
- Photos are shown only inside the app. There is no share, export or upload.

## 9. Data

Migration 2 in SPEC.md section 5.2. Files owned: photo files in the app document folder under `photos/`, each named by a generated id with `.jpg`. Delete all my data removes the rows (with the other tables), then `removeAll()` on the photo store (F-DATA-03). The photo viewer is a modal window, so it draws its own cover through `useAppInactive` (NF-SEC-20).

## 10. Screens

UIUX.md section 5.2 holds the states and texts. The test contract is written at the top of `tests/screens/photos.test.tsx`: one button "Take photo" and one "Choose photo" (no buttons per photo place), "Open photo n of m", "Remove photo n", viewer component `PhotoViewer({ uri, position, total, onClose })` in `src/screens/photo-viewer.tsx` with testID `photo-viewer` and text "Photo n of m" and a "Close" button, cover testID `viewer-privacy-cover`, list thumbnail testID `row-thumbnail` and count label "n photos". The form keeps photo changes in a draft (`usePhotoDraft`) and sends them with Save; removing a saved photo takes effect on Save. When the form opens, `recoverPending` runs once.

## 11. Configuration

`app.config.ts`: `CAMERA` and `WRITE_EXTERNAL_STORAGE` are allowed (the second leaves ALWAYS_BLOCKED), every other blocked permission stays blocked. `plugins/android-security.ts` already sets `maxSdkVersion 32`. Plugins: `expo-image-picker` with a camera text and `microphonePermission: false`, `photosPermission: false`; `expo-media-library` with a save-only text, `photosPermission: false` and `isAccessMediaLocationEnabled: false`. `scripts/check-apk-permissions.mjs` allows CAMERA, and WRITE_EXTERNAL_STORAGE only with `maxSdkVersion` 32 or lower.

## 12. F table

| F-ID | Requirement | Scenario file | Part |
|---|---|---|---|
| F-PHOTO-01 | Photos on the form | features/photo.feature | 2 |
| F-PHOTO-02 | A parking holds at most three photos | features/photo.feature | 2 |
| F-PHOTO-03 | Take a photo with the camera | features/photo.feature | 2 |
| F-PHOTO-04 | Choose photos from the library | features/photo.feature | 2 |
| F-PHOTO-05 | A taken photo is saved to the gallery once | features/photo.feature | 2 |
| F-PHOTO-06 | A refused or failed gallery save still attaches the photo | features/photo.feature | 2 |
| F-PHOTO-07 | Removing or expiring a photo never touches the gallery | features/photo.feature | 2 |
| F-PHOTO-08 | Photos are resized and re-encoded, and unreadable images are refused | features/photo.feature | 2 |
| F-PHOTO-09 | Deleting photos and missing files | features/photo.feature | 2 |
| F-PHOTO-10 | Saving photos is all or nothing | features/photo.feature | 2 |
| F-PHOTO-11 | Photo retention of 30 days | features/photo.feature | 2 |
| F-PHOTO-12 | Clean-up when the app opens | features/photo.feature | 2 |
| F-PHOTO-13 | A photo is not lost when Android closes the app | features/photo.feature | 2 |
| F-PHOTO-14 | The photo store has one contract and two implementations | features/photo.feature | 2 |
| F-PHOTO-15 | Photo rows have one contract and two implementations | features/photo.feature | 2 |
| F-PHOTO-16 | Viewer and list thumbnails | features/photo.feature | 2 |
| NF-SEC-14 | Saved photos carry no metadata | features/sec.feature | 2 |
| NF-SEC-15 | Temporary files are deleted | features/sec.feature | 2 |
| NF-SEC-16 | Part 2 permissions | features/sec.feature | 2 |
| NF-SEC-17 | The gallery port is write-only | features/sec.feature | 2 |
| NF-SEC-18 | Lint rule for the media library | features/sec.feature | 2 |
| NF-SEC-19 | Photo file names are generated and checked | features/sec.feature | 2 |
| NF-SEC-20 | The photo viewer is covered in the app switcher | features/sec.feature | 2 |
| F-DB-13 | Migration 2 adds the photo table | features/db.feature | 2 |
| F-DB-14 | A failed migration 2 keeps the old data | features/db.feature | 2 |
| F-DB-15 | The database enforces the photo rules | features/db.feature | 2 |
| F-DATA-03 | Delete all my data also removes photos | features/data.feature | 2 |
| NF-ARC-03 | Expo code in the photos module lives in one adapter file | features/arc.feature | 2 |
| NF-CI-14 | Photo packages match Expo | features/ci.feature | 2 |

## 13. Test table

Every T-ID covers one requirement and one scenario.

| T-ID | Scenario | F-ID | Test file |
|---|---|---|---|
| T-ARC-005 | SC-ARC-03a | NF-ARC-03 | tests/lint/photo-rules.test.ts |
| T-CI-025 | SC-SEC-16d | NF-SEC-16 | tests/scripts/photo-checks.test.ts |
| T-CI-026 | SC-CI-14a | NF-CI-14 | tests/scripts/photo-checks.test.ts |
| T-DATA-010 | SC-DATA-03a | F-DATA-03 | tests/services/delete-all-photos.test.ts |
| T-DATA-011 | SC-DATA-03b | F-DATA-03 | tests/services/delete-all-photos.test.ts |
| T-DB-030 | SC-DB-13a | F-DB-13 | tests/contract/photo-migration.test.ts |
| T-DB-031 | SC-DB-13b | F-DB-13 | tests/contract/photo-migration.test.ts |
| T-DB-032 | SC-DB-14a | F-DB-14 | tests/contract/photo-migration.test.ts |
| T-DB-033 | SC-DB-15a | F-DB-15 | tests/contract/photo-migration.test.ts |
| T-DB-034 | SC-SEC-19c | NF-SEC-19 | tests/contract/photo-migration.test.ts |
| T-PHOTO-001 | SC-PHOTO-02a | F-PHOTO-02 | tests/unit/photo-rules.test.ts |
| T-PHOTO-002 | SC-PHOTO-08a | F-PHOTO-08 | tests/unit/photo-rules.test.ts |
| T-PHOTO-003 | SC-PHOTO-11a | F-PHOTO-11 | tests/unit/photo-rules.test.ts |
| T-PHOTO-004 | SC-PHOTO-14a | F-PHOTO-14 | tests/contract/photo-store.contract.ts |
| T-PHOTO-005 | SC-PHOTO-09a | F-PHOTO-09 | tests/contract/photo-store.contract.ts |
| T-PHOTO-006 | SC-PHOTO-14b | F-PHOTO-14 | tests/contract/photo-store.contract.ts |
| T-PHOTO-007 | SC-PHOTO-14c | F-PHOTO-14 | tests/contract/photo-store.contract.test.ts |
| T-PHOTO-008 | SC-PHOTO-14d | F-PHOTO-14 | tests/contract/photo-store.contract.test.ts |
| T-PHOTO-009 | SC-PHOTO-15a | F-PHOTO-15 | tests/contract/photos.contract.ts |
| T-PHOTO-010 | SC-PHOTO-15b | F-PHOTO-15 | tests/contract/photos.contract.ts |
| T-PHOTO-011 | SC-PHOTO-10a | F-PHOTO-10 | tests/contract/photos.contract.ts |
| T-PHOTO-012 | SC-PHOTO-15c | F-PHOTO-15 | tests/contract/photos.contract.ts |
| T-PHOTO-013 | SC-PHOTO-15d | F-PHOTO-15 | tests/contract/photos.contract.ts |
| T-PHOTO-014 | SC-PHOTO-11b | F-PHOTO-11 | tests/contract/photos.contract.ts |
| T-PHOTO-015 | SC-PHOTO-12a | F-PHOTO-12 | tests/contract/photos.contract.ts |
| T-PHOTO-016 | SC-PHOTO-15e | F-PHOTO-15 | tests/contract/photos.contract.test.ts |
| T-PHOTO-020 | SC-PHOTO-05a | F-PHOTO-05 | tests/services/photo-service.test.ts |
| T-PHOTO-021 | SC-PHOTO-05b | F-PHOTO-05 | tests/services/photo-service.test.ts |
| T-PHOTO-022 | SC-PHOTO-03a | F-PHOTO-03 | tests/services/photo-service.test.ts |
| T-PHOTO-023 | SC-PHOTO-04a | F-PHOTO-04 | tests/services/photo-service.test.ts |
| T-PHOTO-024 | SC-PHOTO-06a | F-PHOTO-06 | tests/services/photo-service.test.ts |
| T-PHOTO-025 | SC-PHOTO-03b | F-PHOTO-03 | tests/services/photo-service.test.ts |
| T-PHOTO-026 | SC-PHOTO-08b | F-PHOTO-08 | tests/services/photo-service.test.ts |
| T-PHOTO-027 | SC-PHOTO-08c | F-PHOTO-08 | tests/services/photo-service.test.ts |
| T-PHOTO-028 | SC-PHOTO-02b | F-PHOTO-02 | tests/services/photo-service.test.ts |
| T-PHOTO-029 | SC-PHOTO-02c | F-PHOTO-02 | tests/services/photo-service.test.ts |
| T-PHOTO-030 | SC-SEC-15a | NF-SEC-15 | tests/services/photo-service.test.ts |
| T-PHOTO-031 | SC-PHOTO-13a | F-PHOTO-13 | tests/services/photo-service.test.ts |
| T-PHOTO-040 | SC-PHOTO-10b | F-PHOTO-10 | tests/services/parking-photos.test.ts |
| T-PHOTO-041 | SC-PHOTO-16a | F-PHOTO-16 | tests/services/parking-photos.test.ts |
| T-PHOTO-042 | SC-PHOTO-02d | F-PHOTO-02 | tests/services/parking-photos.test.ts |
| T-PHOTO-043 | SC-PHOTO-02e | F-PHOTO-02 | tests/services/parking-photos.test.ts |
| T-PHOTO-044 | SC-PHOTO-10c | F-PHOTO-10 | tests/services/parking-photos.test.ts |
| T-PHOTO-045 | SC-PHOTO-10d | F-PHOTO-10 | tests/services/parking-photos.test.ts |
| T-PHOTO-046 | SC-PHOTO-10e | F-PHOTO-10 | tests/services/parking-photos.test.ts |
| T-PHOTO-047 | SC-PHOTO-09b | F-PHOTO-09 | tests/services/parking-photos.test.ts |
| T-PHOTO-048 | SC-PHOTO-09c | F-PHOTO-09 | tests/services/parking-photos.test.ts |
| T-PHOTO-049 | SC-PHOTO-09d | F-PHOTO-09 | tests/services/parking-photos.test.ts |
| T-PHOTO-050 | SC-PHOTO-07a | F-PHOTO-07 | tests/services/parking-photos.test.ts |
| T-PHOTO-060 | SC-PHOTO-11c | F-PHOTO-11 | tests/services/parking-photos.test.ts |
| T-PHOTO-061 | SC-PHOTO-11d | F-PHOTO-11 | tests/services/parking-photos.test.ts |
| T-PHOTO-062 | SC-PHOTO-11e | F-PHOTO-11 | tests/services/parking-photos.test.ts |
| T-PHOTO-063 | SC-PHOTO-07b | F-PHOTO-07 | tests/services/parking-photos.test.ts |
| T-PHOTO-064 | SC-PHOTO-12b | F-PHOTO-12 | tests/services/parking-photos.test.ts |
| T-PHOTO-065 | SC-SEC-15b | NF-SEC-15 | tests/services/parking-photos.test.ts |
| T-PHOTO-066 | SC-PHOTO-09e | F-PHOTO-09 | tests/services/parking-photos.test.ts |
| T-PHOTO-067 | SC-PHOTO-12c | F-PHOTO-12 | tests/services/parking-photos.test.ts |
| T-PHOTO-070 | SC-PHOTO-03c | F-PHOTO-03 | tests/adapter/photo-adapters.test.ts |
| T-PHOTO-071 | SC-PHOTO-13b | F-PHOTO-13 | tests/adapter/photo-adapters.test.ts |
| T-PHOTO-072 | SC-PHOTO-04b | F-PHOTO-04 | tests/adapter/photo-adapters.test.ts |
| T-PHOTO-073 | SC-PHOTO-05c | F-PHOTO-05 | tests/adapter/photo-adapters.test.ts |
| T-PHOTO-074 | SC-PHOTO-05d | F-PHOTO-05 | tests/adapter/photo-adapters.test.ts |
| T-PHOTO-075 | SC-PHOTO-06b | F-PHOTO-06 | tests/adapter/photo-adapters.test.ts |
| T-PHOTO-080 | SC-PHOTO-01a | F-PHOTO-01 | tests/screens/photos.test.tsx |
| T-PHOTO-081 | SC-PHOTO-01b | F-PHOTO-01 | tests/screens/photos.test.tsx |
| T-PHOTO-082 | SC-PHOTO-02f | F-PHOTO-02 | tests/screens/photos.test.tsx |
| T-PHOTO-083 | SC-PHOTO-02g | F-PHOTO-02 | tests/screens/photos.test.tsx |
| T-PHOTO-084 | SC-PHOTO-03d | F-PHOTO-03 | tests/screens/photos.test.tsx |
| T-PHOTO-085 | SC-PHOTO-08d | F-PHOTO-08 | tests/screens/photos.test.tsx |
| T-PHOTO-086 | SC-PHOTO-06c | F-PHOTO-06 | tests/screens/photos.test.tsx |
| T-PHOTO-087 | SC-PHOTO-07c | F-PHOTO-07 | tests/screens/photos.test.tsx |
| T-PHOTO-088 | SC-PHOTO-10f | F-PHOTO-10 | tests/screens/photos.test.tsx |
| T-PHOTO-089 | SC-PHOTO-13c | F-PHOTO-13 | tests/screens/photos.test.tsx |
| T-PHOTO-090 | SC-PHOTO-01c | F-PHOTO-01 | tests/screens/photos.test.tsx |
| T-PHOTO-091 | SC-PHOTO-09f | F-PHOTO-09 | tests/screens/photos.test.tsx |
| T-PHOTO-092 | SC-PHOTO-10g | F-PHOTO-10 | tests/screens/photos.test.tsx |
| T-PHOTO-093 | SC-PHOTO-16b | F-PHOTO-16 | tests/screens/photos.test.tsx |
| T-PHOTO-094 | SC-PHOTO-16c | F-PHOTO-16 | tests/screens/photos.test.tsx |
| T-PHOTO-095 | SC-PHOTO-09g | F-PHOTO-09 | tests/screens/photos.test.tsx |
| T-PHOTO-096 | SC-PHOTO-12d | F-PHOTO-12 | tests/screens/photo-clean-up.test.tsx |
| T-SEC-028 | SC-SEC-14a | NF-SEC-14 | tests/unit/photo-rules.test.ts |
| T-SEC-029 | SC-SEC-14b | NF-SEC-14 | tests/unit/photo-rules.test.ts |
| T-SEC-030 | SC-SEC-19a | NF-SEC-19 | tests/unit/photo-rules.test.ts |
| T-SEC-031 | SC-SEC-19b | NF-SEC-19 | tests/contract/photo-store.contract.ts |
| T-SEC-032 | SC-SEC-14c | NF-SEC-14 | tests/services/photo-service.test.ts |
| T-SEC-033 | SC-SEC-14d | NF-SEC-14 | tests/services/photo-service.test.ts |
| T-SEC-034 | SC-SEC-18a | NF-SEC-18 | tests/lint/photo-rules.test.ts |
| T-SEC-035 | SC-SEC-18b | NF-SEC-18 | tests/lint/photo-rules.test.ts |
| T-SEC-036 | SC-SEC-18c | NF-SEC-18 | tests/lint/photo-rules.test.ts |
| T-SEC-038 | SC-SEC-17a | NF-SEC-17 | tests/adapter/photo-adapters.test.ts |
| T-SEC-039 | SC-SEC-16a | NF-SEC-16 | tests/config/photo-permissions.test.ts |
| T-SEC-040 | SC-SEC-16b | NF-SEC-16 | tests/config/photo-permissions.test.ts |
| T-SEC-041 | SC-SEC-16c | NF-SEC-16 | tests/config/photo-permissions.test.ts |
| T-SEC-042 | SC-SEC-20a | NF-SEC-20 | tests/screens/photos.test.tsx |
