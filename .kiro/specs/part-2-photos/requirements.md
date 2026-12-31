# Part 2 requirements: photos

Source of truth for contracts, limits and constants is SPEC.md. This file only lists requirements, their scenarios and their planned tests. Nothing here redefines a value.

## ID format (read by scripts/check-traceability.mjs)

- A requirement starts with a line `### F-<AREA>-<nn>: <title>   (Part 2)` or `### NF-<AREA>-<nn>: <title>   (Part 2)`. AREA is 2 to 5 capital letters.
- Each requirement block holds exactly one line `Scenarios: <SC-ids, comma separated>` and one line `Tests: <T-ids, comma separated>`.
- Scenario ID: `SC-<AREA>-<nn><letter>`, for example `SC-PHOTO-02b`. Its Gherkin scenario in `.kiro/specs/part-2-photos/features/<area>.feature` carries the tags `@F-<AREA>-<nn>` (or `@NF-...`) and `@SC-<AREA>-<nn><letter>`.
- Test ID: `T-<AREA>-<nnn>`. The test name starts with the ID, for example `it("T-PHOTO-020: ...")`. Each T-ID covers exactly one requirement and one scenario. The table in design.md maps them. A requirement may list tests of another area when the check lives there (NF-SEC-16 lists three config tests and an APK script test).
- Every requirement has at least one scenario and one test. Numbers are never reused. Part 2 continues the numbering of Part 1: F-DB-13 and up, F-DATA-03, NF-ARC-03, NF-CI-14, NF-SEC-14 and up, T-DB-030 and up, T-DATA-010, T-ARC-005, T-CI-025 and up, T-SEC-028 and up. Test numbers inside an area may skip.
- The traceability script reads every folder in `.kiro/specs` together, so a test of one Part is never reported as unlisted.
- Error codes E_IMAGE and E_PHOTO_LIMIT are defined once in SPEC.md.

Areas: PHOTO (Photos), DB (Database), SEC (Security), DATA (Delete all data), ARC (Architecture), CI (Continuous integration).

Part 1 tests that Part 2 changes on purpose (the code batch updates them together with the code): T-DB-001 and the other migration-1 expectations of `user_version` (now 2), T-DATA-001 to T-DATA-009 (`deleteAllData` takes the photo store), T-SEC-013 and T-SEC-024 (the permission lists), T-CI-007 (the APK allow list), T-SEC-012 (the media library rule), and the Part 1 helpers (`createParkingService` takes the photo repository and store, `AppServices` has `photos`).


## Photos

### F-PHOTO-01: Photos on the form   (Part 2)

- R1. THE add and edit screen SHALL show a "Photos" heading and the photos in one row.
- R2. WHILE there are fewer than 3 photos THE screen SHALL offer "Take photo" and "Choose photo" once each, and WHILE there are 3 photos both SHALL be gone.
- R3. EACH photo SHALL offer opening it full screen and removing it.
- R4. THE screen SHALL show "Kept in the app for 30 days. Photos you take are also saved to your gallery." at the end of the section.
- R5. EVERY photo button SHALL have an accessibility label and a target of at least 48 dp.

Scenarios: SC-PHOTO-01a, SC-PHOTO-01b, SC-PHOTO-01c
Tests: T-PHOTO-080, T-PHOTO-081, T-PHOTO-090

### F-PHOTO-02: A parking holds at most three photos   (Part 2)

- R1. THE constants SHALL be MAX_PHOTOS 3, PHOTO_DAYS 30, PHOTO_MAX_SIDE 1600 and PHOTO_QUALITY 0.7.
- R2. IF a save would leave a parking with more than 3 photos THEN THE system SHALL refuse it with E_PHOTO_LIMIT and write nothing.
- R3. WHEN the user takes or chooses a photo with no free place THE system SHALL return E_PHOTO_LIMIT and not open the camera or the library.
- R4. WHEN the user chooses several photos THE system SHALL fill only the free places and report the photos left out.
- R5. WHEN the user removes a photo in an edit THE place SHALL be free again for a new photo in the same save.

Scenarios: SC-PHOTO-02a, SC-PHOTO-02b, SC-PHOTO-02c, SC-PHOTO-02d, SC-PHOTO-02e, SC-PHOTO-02f, SC-PHOTO-02g
Tests: T-PHOTO-001, T-PHOTO-028, T-PHOTO-029, T-PHOTO-042, T-PHOTO-043, T-PHOTO-082, T-PHOTO-083

### F-PHOTO-03: Take a photo with the camera   (Part 2)

- R1. WHEN the user takes a photo THE system SHALL open the camera only when camera permission is granted.
- R2. IF camera permission is refused THEN THE screen SHALL explain it in one sentence and "Choose photo" SHALL still work.
- R3. IF the user cancels the camera THEN THE system SHALL attach nothing and save nothing to the gallery.

Scenarios: SC-PHOTO-03a, SC-PHOTO-03b, SC-PHOTO-03c, SC-PHOTO-03d
Tests: T-PHOTO-022, T-PHOTO-025, T-PHOTO-070, T-PHOTO-084

### F-PHOTO-04: Choose photos from the library   (Part 2)

- R1. WHEN the user chooses photos THE system SHALL use the system photo picker with the number of free places as the limit.
- R2. THE system SHALL NOT save a chosen photo to the gallery again.
- R3. THE system SHALL ask for no library permission to choose photos.

Scenarios: SC-PHOTO-04a, SC-PHOTO-04b
Tests: T-PHOTO-023, T-PHOTO-072

### F-PHOTO-05: A taken photo is saved to the gallery once   (Part 2)

- R1. WHEN the user accepts a photo in the camera THE system SHALL save the full-quality original to the gallery first and then make the smaller app copy.
- R2. THE system SHALL save each taken photo to the gallery once.
- R3. WHEN permission to save is missing THE system SHALL ask for write-only permission, only when a photo is taken.
- R4. THE gallery save SHALL use only saveToLibraryAsync.

Scenarios: SC-PHOTO-05a, SC-PHOTO-05b, SC-PHOTO-05c, SC-PHOTO-05d
Tests: T-PHOTO-020, T-PHOTO-021, T-PHOTO-073, T-PHOTO-074

### F-PHOTO-06: A refused or failed gallery save still attaches the photo   (Part 2)

- R1. IF the gallery save is refused or fails THEN THE system SHALL still attach the photo.
- R2. IF the gallery save is refused or fails THEN THE screen SHALL show "Added here, but not saved to your gallery".
- R3. THE gallery adapter SHALL return false instead of throwing when saving fails.

Scenarios: SC-PHOTO-06a, SC-PHOTO-06b, SC-PHOTO-06c
Tests: T-PHOTO-024, T-PHOTO-075, T-PHOTO-086

### F-PHOTO-07: Removing or expiring a photo never touches the gallery   (Part 2)

- R1. WHEN the user removes a photo THE confirmation SHALL say "Your gallery copy stays."
- R2. WHEN a photo is removed or expires THE system SHALL call nothing on the gallery or the camera.

Scenarios: SC-PHOTO-07a, SC-PHOTO-07b, SC-PHOTO-07c
Tests: T-PHOTO-050, T-PHOTO-063, T-PHOTO-087

### F-PHOTO-08: Photos are resized and re-encoded, and unreadable images are refused   (Part 2)

- R1. THE system SHALL resize a photo so the longest side is at most 1600 px and never enlarge it.
- R2. THE system SHALL re-encode a photo as JPEG at quality 0.7.
- R3. IF an image cannot be decoded THEN THE system SHALL refuse it with E_IMAGE, attach nothing and delete its temporary file.
- R4. THE message SHALL be "That photo could not be used. Please choose another." with no path or technical text.

Scenarios: SC-PHOTO-08a, SC-PHOTO-08b, SC-PHOTO-08c, SC-PHOTO-08d
Tests: T-PHOTO-002, T-PHOTO-026, T-PHOTO-027, T-PHOTO-085

### F-PHOTO-09: Deleting photos and missing files   (Part 2)

- R1. WHEN a photo is removed or its parking is deleted THE system SHALL change the database first and delete the file after.
- R2. IF a file is missing or cannot be deleted THEN THE system SHALL not fail and SHALL not crash.
- R3. WHILE a photo file is missing THE photo SHALL show "Photo not available" and a Remove button, with no error.
- R4. WHEN a restored database has no photo files THE records SHALL show and clean-up SHALL work without error.

Scenarios: SC-PHOTO-09a, SC-PHOTO-09b, SC-PHOTO-09c, SC-PHOTO-09d, SC-PHOTO-09e, SC-PHOTO-09f, SC-PHOTO-09g
Tests: T-PHOTO-005, T-PHOTO-047, T-PHOTO-048, T-PHOTO-049, T-PHOTO-066, T-PHOTO-091, T-PHOTO-095

### F-PHOTO-10: Saving photos is all or nothing   (Part 2)

- R1. WHEN a parking is saved with new photos THE system SHALL write the new files first and then change the database in one transaction.
- R2. IF the save fails THEN THE system SHALL delete the new files and keep the old record, its photo rows and its files.
- R3. THE new photo rows SHALL carry the day the photo was added, from the clock.
- R4. THE form SHALL write no photo file before Save.

Scenarios: SC-PHOTO-10a, SC-PHOTO-10b, SC-PHOTO-10c, SC-PHOTO-10d, SC-PHOTO-10e, SC-PHOTO-10f, SC-PHOTO-10g
Tests: T-PHOTO-011, T-PHOTO-040, T-PHOTO-044, T-PHOTO-045, T-PHOTO-046, T-PHOTO-088, T-PHOTO-092

### F-PHOTO-11: Photo retention of 30 days   (Part 2)

- R1. THE system SHALL delete a photo when its added day is more than PHOTO_DAYS before today: kept on day 30, deleted on day 31.
- R2. THE system SHALL keep the photos of the most recent parking, however old they are.
- R3. WHEN a photo expires THE parking record SHALL stay as it was.

Scenarios: SC-PHOTO-11a, SC-PHOTO-11b, SC-PHOTO-11c, SC-PHOTO-11d, SC-PHOTO-11e
Tests: T-PHOTO-003, T-PHOTO-014, T-PHOTO-060, T-PHOTO-061, T-PHOTO-062

### F-PHOTO-12: Clean-up when the app opens   (Part 2)

- R1. WHEN the home screen has shown its first content THE app SHALL run clean-up once.
- R2. THE clean-up SHALL delete expired photos and every photo file that no record uses.
- R3. NOTHING SHALL run in the background and no timer SHALL be left.

Scenarios: SC-PHOTO-12a, SC-PHOTO-12b, SC-PHOTO-12c, SC-PHOTO-12d
Tests: T-PHOTO-015, T-PHOTO-064, T-PHOTO-067, T-PHOTO-096

### F-PHOTO-13: A photo is not lost when Android closes the app   (Part 2)

- R1. WHEN the form opens THE system SHALL read ImagePicker.getPendingResultAsync and attach every photo it returns, up to the free places.
- R2. A recovered camera photo SHALL be saved to the gallery once like any taken photo.
- R3. Cancelled and failed entries SHALL be ignored.
- R4. A recovered photo that came from the photo picker SHALL NOT be saved to the gallery again. WHEN the camera opens THE app SHALL mark it as open with an empty file in its cache folder, because Android does not say where a held-back result came from. A held-back result without that file came from the picker.

Scenarios: SC-PHOTO-13a, SC-PHOTO-13b, SC-PHOTO-13c
Tests: T-PHOTO-031, T-PHOTO-071, T-PHOTO-089

### F-PHOTO-14: The photo store has one contract and two implementations   (Part 2)

- R1. THE file store (on a stand-in file system) and the fake store SHALL pass the same contract suite.
- R2. THE file store SHALL keep photos in its own folder and remove only that folder's photos on removeAll.

Scenarios: SC-PHOTO-14a, SC-PHOTO-14b, SC-PHOTO-14c, SC-PHOTO-14d
Tests: T-PHOTO-004, T-PHOTO-006, T-PHOTO-007, T-PHOTO-008

### F-PHOTO-15: Photo rows have one contract and two implementations   (Part 2)

- R1. THE SQLite photo repository and the fake SHALL pass the same contract suite.
- R2. Photo rows SHALL be saved and changed together with their parking, with positions 1 to 3 in order.
- R3. THE list summary SHALL give each parking its photo count and first photo.

Scenarios: SC-PHOTO-15a, SC-PHOTO-15b, SC-PHOTO-15c, SC-PHOTO-15d, SC-PHOTO-15e
Tests: T-PHOTO-009, T-PHOTO-010, T-PHOTO-012, T-PHOTO-013, T-PHOTO-016

### F-PHOTO-16: Viewer and list thumbnails   (Part 2)

- R1. A photo SHALL open the photo full screen with "Photo <n> of <total>" and a Close button.
- R2. A list row SHALL show the first photo as a thumbnail and, with several photos, their count with the spoken label "<n> photos".
- R3. A parking without photos SHALL show neither.

Scenarios: SC-PHOTO-16a, SC-PHOTO-16b, SC-PHOTO-16c
Tests: T-PHOTO-041, T-PHOTO-093, T-PHOTO-094


## Security and privacy

### NF-SEC-14: Saved photos carry no metadata   (Part 2)

- R1. THE app copy of a photo SHALL contain no Exif, XMP or GPS data, even when the image processor leaves it in.
- R2. IF the processed bytes are not a JPEG THEN THE system SHALL refuse them with E_IMAGE.

Scenarios: SC-SEC-14a, SC-SEC-14b, SC-SEC-14c, SC-SEC-14d
Tests: T-SEC-028, T-SEC-029, T-SEC-032, T-SEC-033

### NF-SEC-15: Temporary files are deleted   (Part 2)

- R1. WHEN the app copy of a photo is made THE system SHALL delete the temporary file of the camera or the picker.
- R2. WHEN clean-up runs THE system SHALL delete temporary files left by an earlier run.

Scenarios: SC-SEC-15a, SC-SEC-15b
Tests: T-PHOTO-030, T-PHOTO-065

### NF-SEC-16: Part 2 permissions   (Part 2)

- R1. THE app SHALL request exactly two Android permissions: CAMERA, and WRITE_EXTERNAL_STORAGE with maxSdkVersion 32.
- R2. EVERY other permission in the blocked list SHALL stay blocked, and INTERNET SHALL stay blocked in a release build.
- R3. THE image picker plugin SHALL have no microphone permission, and the media library plugin SHALL ask to save only, with no location or read permission.
- R4. THE APK check SHALL pass CAMERA and WRITE_EXTERNAL_STORAGE up to SDK 32 and fail WRITE_EXTERNAL_STORAGE without that limit and every other permission.

Scenarios: SC-SEC-16a, SC-SEC-16b, SC-SEC-16c, SC-SEC-16d
Tests: T-SEC-039, T-SEC-040, T-SEC-041, T-CI-025

### NF-SEC-17: The gallery port is write-only   (Part 2)

- R1. THE GalleryPort SHALL have exactly two functions: pickPhotos and savePhoto.
- R2. THE app SHALL never list, edit, move or delete gallery photos, and SHALL never create albums.

Scenarios: SC-SEC-17a
Tests: T-SEC-038

### NF-SEC-18: Lint rule for the media library   (Part 2)

- R1. A lint rule SHALL allow expo-media-library only in src/features/photos/adapters.ts.
- R2. IN the adapter ONLY saveToLibraryAsync and the write-only permission functions SHALL be importable; a namespace or default import SHALL fail.
- R3. A test SHALL fail if any file in src mentions a delete, album, edit or list function of the library.

Scenarios: SC-SEC-18a, SC-SEC-18b, SC-SEC-18c
Tests: T-SEC-034, T-SEC-035, T-SEC-036

### NF-SEC-19: Photo file names are generated and checked   (Part 2)

- R1. A photo file name SHALL be a generated id followed by .jpg, with no path characters.
- R2. THE photo store SHALL refuse any other name before it touches a file.
- R3. A database row with another file name SHALL be refused before use.

Scenarios: SC-SEC-19a, SC-SEC-19b, SC-SEC-19c
Tests: T-SEC-030, T-SEC-031, T-DB-034

### NF-SEC-20: The photo viewer is covered in the app switcher   (Part 2)

- R1. WHILE the app is not active THE photo viewer SHALL show a neutral cover above the photo.

Scenarios: SC-SEC-20a
Tests: T-SEC-042


## Database

### F-DB-13: Migration 2 adds the photo table   (Part 2)

- R1. A new database SHALL end at user_version 2 with the table parking_photo and the index parking_photo_added_idx, as written in SPEC.md 5.2.
- R2. A database at user_version 1 with records SHALL be upgraded and keep every building, zone and parking.

Scenarios: SC-DB-13a, SC-DB-13b
Tests: T-DB-030, T-DB-031

### F-DB-14: A failed migration 2 keeps the old data   (Part 2)

- R1. IF migration 2 fails THEN user_version SHALL stay 1, the records SHALL stay and the photo table SHALL not exist.

Scenarios: SC-DB-14a
Tests: T-DB-032

### F-DB-15: The database enforces the photo rules   (Part 2)

- R1. THE database SHALL refuse a position outside 1 to 3, a badly shaped date, a repeated file name, an unknown parking and a wrongly typed value.
- R2. WHEN a parking is deleted THE database SHALL delete its photo rows.

Scenarios: SC-DB-15a
Tests: T-DB-033


## Delete all my data

### F-DATA-03: Delete all my data also removes photos   (Part 2)

- R1. WHEN the user deletes all data THE system SHALL delete every photo row and every photo file, and no photo file name SHALL stay readable in the database files.
- R2. IF a photo file cannot be removed THEN THE system SHALL report it instead of success, after the rows are gone.

Scenarios: SC-DATA-03a, SC-DATA-03b
Tests: T-DATA-010, T-DATA-011


## Architecture

### NF-ARC-03: Expo code in the photos module lives in one adapter file   (Part 2)

- R1. EXPO packages SHALL be importable in src/features/photos/adapters.ts only; the photo service, rules and stores SHALL import no Expo package.

Scenarios: SC-ARC-03a
Tests: T-ARC-005


## Continuous integration

### NF-CI-14: Photo packages match Expo   (Part 2)

- R1. THE packages expo-image-picker, expo-media-library, expo-image-manipulator and expo-file-system SHALL be exact direct dependencies inside the range Expo lists, and the lock file SHALL match.

Scenarios: SC-CI-14a
Tests: T-CI-026
