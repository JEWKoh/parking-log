# SPEC.md: Parking Log master spec

This is the single source of truth for Parking Log. A reader needs nothing else to build, test or review it. FRAMEWORK.md holds the working method (version 2) and is never edited here. LIFECYCLE.md shows which stage of the work is done, not needed or open. UIUX.md holds colours, type and spacing. DECISIONS.md holds the reasons for choices. SECURITY.md holds the threat model, the MASVS table and the personal data table. Where documents disagree, this file wins.

## 1. Purpose

Parking Log is an offline phone app that records where the user parked: building, zone (if the building has zones), level, lot number, date and up to 3 photos. It later shows trends for 4 or 8 weeks and the levels the user usually picks in each building.

- Android first. The same code also bundles for iOS. iOS is bundled in CI but is not released or tested on a device unless a later change says so.
- Simplicity first. Anything not in section 2 is not built.
- It is a real, store-quality app. No placeholders, no sample data, no ready-made buildings.
- The app cannot tell whether a parking spot is legal. The app, the README and every store text never say or suggest that a record proves legal parking.

## 2. Scope and what is out

### 2.1 In scope: the parking record

Each parking record has exactly:

- **Building**: chosen from the saved buildings, or added as a new one. Required.
- **Zone**: only for buildings that have zones, such as large malls and the airport. Required for those buildings, not shown for others.
- **Level**: chosen from a dropdown. Required. An open-air car park uses "Open air".
- **Lot number**: typed. Required, 1 to 20 characters after trimming. Text, so "A-12" and "007" work.
- **Date**: defaults to today. A future date, or one more than 60 days ago, is not allowed.
- **Photos**: 0 to 3, from the camera or the photo library (Part 2).

Each saved building has:

- A UUID made once when added. Parkings store the UUID, so renaming a building updates every past record.
- A name of 1 to 80 characters after trimming. No two names are the same ignoring case and extra spaces.
- An optional Home mark. At most one building is Home. Home is only a building and does not fill zone, level or lot.
- An optional list of zones, added and edited by the user like buildings. Each zone has its own UUID and a name of 1 to 30 characters. No duplicate names inside one building. Renaming a zone updates every past record.

### 2.2 Out of scope

Do NOT add: addresses, GPS, maps, location permission, cost, duration, start or end time, timers, reminders, notifications, notes, vehicles, accounts, cloud sync, a server, analytics, ads, export, search, settings, onboarding, or AI features.

## 3. Parts and batches

| Part | Name | Content |
|---|---|---|
| 1 | Records | App shell, local storage, CI, saved buildings and zones, Home, parking create, edit and delete, delete all my data, security basics |
| 2 | Photos | Camera and library photos, gallery save, 30-day photo clean-up, migration 2 |
| 3 | Trends | Trends tab, weekly bars, usual levels with strength and trend, 60-day record expiry with memory, chips on the form, migration 3 |
| 4 | Store | Store builds, signing, listing, privacy policy, store checks |
| 5 | Quality | Framework version 2 with the lifecycle check, licence audit and coverage limits. No change of the app |
| 6 | Journeys | User journeys, functional and technical end-to-end tests on an emulator. No change of the app |

The work is cut by feature, because this is one app without services. One branch and one pull request per Part (`part-<n>-<name>`), because the batches of a Part are only useful together. Inside a Part, work is split into batches `K-<part>.<batch>.<n>`. Part 1 batches: 1.1 project set-up, 1.2 spec documents and failing tests, 1.3 storage, rules and configuration, 1.4 screens, 1.5 CI and wrap-up (see `.kiro/specs/part-1-records/tasks.md`). Part 2 batches: 2.1 spec documents, 2.2 feature files and failing tests, 2.3 storage, rules and configuration, 2.4 screens, 2.5 CI and wrap-up (see `.kiro/specs/part-2-photos/tasks.md`). Part 3 batches: 3.1 spec documents, 3.2 feature files and failing tests, 3.3 storage, rules, services and the two start-of-Part-3 fixes, 3.4 screens, 3.5 CI, documents and review (see `.kiro/specs/part-3-trends/tasks.md`). Part 4 batches: 4.1 spec documents and the start-of-Part fix (sheet bottom inset, F-UI-14), 4.2 Android build and CI, 4.3 iOS, listing, policy and checklist, 4.4 documents and review (see `.kiro/specs/part-4-store/tasks.md`).

Part 1 built no photo, trend or expiry code. The 60-day record expiry runs together with the memory update, so it ships in Part 3 (D-12). Part 1 and Part 2 kept records and enforced the 60-day date window on new and changed dates. From Part 3 the app deletes records older than 60 days, shows the line "Records are kept for 60 days." at the end of the parking list, and starts with the two fixes of section 5.5.

## 4. Contracts, limits and constants

Each value is defined here once. Code names each constant in one file (`src/shared/constants.ts`). Tests import the constant, not a copy.

### 4.1 Constants

| Constant | Value | Meaning |
|---|---|---|
| BUILDING_NAME_MAX | 80 | Building name length, after trimming |
| ZONE_NAME_MAX | 30 | Zone name length, after trimming |
| LEVEL_MAX | 20 | Level length (also the "Other" text) |
| LOT_MAX | 20 | Lot number length, after trimming |
| RECORD_DAYS | 60 | A date more than 60 days before today is refused; records expire after 60 days (Part 3) |
| MAX_PHOTOS | 3 | Photos per parking (Part 2) |
| PHOTO_DAYS | 30 | Photos are deleted 30 days after they were added (Part 2) |
| PHOTO_MAX_SIDE | 1600 | Longest side of a stored photo in pixels, never enlarged (Part 2) |
| PHOTO_QUALITY | 0.7 | JPEG quality of a stored photo (Part 2) |
| RECENT_LEVELS | 5 | Recently used levels at the top of the level dropdown |
| DECAY | 0.8 | Score multiplier per visit (Part 3) |
| FORGET_BELOW | 0.5 | A level whose score falls below this is forgotten (Part 3) |
| MAX_SCORE | 5 | Score cap and number of dots (Part 3) |
| TOP_LEVELS | 3 | Levels shown per building card (Part 3) |
| TOP_BUILDINGS | 5 | Rows in "Most used buildings" (Part 3) |
| RANGE_DAYS | 28 and 56 | The 4-week and 8-week ranges, as entries of one list (Part 3) |
| TREND_DAYS | 28 | Trend compares the last 28 days with the 28 days before (Part 3) |
| MEMORY_DAYS | 180 | Stored memory of a building is deleted when its last visit is older than this (Part 3) |
| TARGET_SDK_MIN | 36 | Lowest Android target and compile SDK (Part 4) |
| PAGE_SIZE_MIN | 16384 | Native libraries are aligned to this many bytes (Part 4) |
| MAX_CONTENT_WIDTH | 640 | Widest content of a screen in dp, centred on larger windows (Part 4) |
| MAX_APK_MB | 112 | Largest `.apk` that the package check accepts; our own limit, about 20 percent above the measured 92.9 MB, not a store limit (Part 4, D-53) |
| MAX_AAB_MB | 76 | Largest `.aab` that the package check accepts; our own limit, about 20 percent above the measured 63.1 MB, not a store limit (Part 4, D-53) |
| POLICY_URL | `https://jewkoh.github.io/parking-log/privacy/` | The privacy policy page on GitHub Pages (Part 4) |
| OPEN_AIR | "OPEN_AIR" | Stored code for the Open air level, displayed as "Open air" |

### 4.2 Error codes

| Code | Meaning | Safe message |
|---|---|---|
| E_VALIDATION | A value is missing, too long, badly shaped or outside the date window | Names the field, for example "Enter the lot number" |
| E_DUPLICATE | A building or zone name already exists | "That name is already saved." |
| E_IN_USE | A building or zone is used by a parking | "This is used by a saved parking, so it cannot be deleted." |
| E_NOT_FOUND | A building, zone or parking does not exist | "That item could not be found." |
| E_DB_DAMAGED | quick_check failed when opening the database | "The saved data looks damaged. A copy was kept. Nothing was deleted." When the copy could not be made: "The saved data looks damaged. No copy could be made. Nothing was deleted." Any other open failure is not E_DB_DAMAGED. |
| E_IMAGE | A picked image cannot be decoded (Part 2) | "That photo could not be used. Please choose another." |
| E_PHOTO_LIMIT | A fourth photo was added (Part 2) | "A parking can hold up to 3 photos." |

Check order when saving a parking: shape and length of each field (building, level, lot number), then existence of building and zone, then the zone rules, then the date window, then the write. Nothing is written before every check passes. The checks do not stop at the first problem: an E_VALIDATION error carries the first problem as its field and message and lists every problem (field and message) in the same order, so the form can show all of them at once. A missing or unknown building stops the checks that need it (zone), and an unknown building is still E_NOT_FOUND when no field has a problem.

### 4.3 Level options

Dropdown order: levels used before at this building (most recent first, at most 5, no repeats); "Open air"; basements B1, B2, B2M, B3, B4, B5; levels 1 to 21; "Other", which asks for the level as printed on the sign (at most 20 characters). For levels 1 to 21 a small choice beside the dropdown offers none, A or B and the value is saved as one string such as "3A". "Open air" is saved as OPEN_AIR. The list has a small heading above each group: "Used here" (hidden when empty), "Open air", "Basement", "Levels" and "Other". A level is saved in capitals with every run of spaces reduced to one ("3a" and "3A" are the same level, "mezzanine  2" is "MEZZANINE 2"); the limit of 20 characters applies after this change. Levels saved earlier are not rewritten.

### 4.4 Dates

`parked_on` is the phone's local calendar date `YYYY-MM-DD`, never derived from UTC. "Today" always comes from the injected clock. When editing a parking with an unchanged date, an old date is accepted (D-13).

## 5. Data model and retention

`PRAGMA user_version` tracks migrations. `foreign_keys` is ON for every connection. Until the first store release an existing migration is changed directly when this spec changes it; after that a released migration is never edited.

### 5.1 Migration 1 (Part 1)

```sql
CREATE TABLE building (
  id         TEXT PRIMARY KEY NOT NULL,
  name       TEXT NOT NULL COLLATE NOCASE UNIQUE
             CHECK (name = trim(name) AND length(name) BETWEEN 1 AND 80),
  is_home    INTEGER NOT NULL DEFAULT 0 CHECK (is_home IN (0, 1)),
  created_at TEXT NOT NULL
) STRICT;
CREATE UNIQUE INDEX building_one_home_idx ON building (is_home) WHERE is_home = 1;

CREATE TABLE building_zone (
  id          TEXT PRIMARY KEY NOT NULL,
  building_id TEXT NOT NULL REFERENCES building(id) ON DELETE CASCADE,
  name        TEXT NOT NULL COLLATE NOCASE
              CHECK (name = trim(name) AND length(name) BETWEEN 1 AND 30),
  created_at  TEXT NOT NULL,
  UNIQUE (building_id, name),
  UNIQUE (building_id, id)
) STRICT;

CREATE TABLE parking (
  id          TEXT PRIMARY KEY NOT NULL,
  building_id TEXT NOT NULL REFERENCES building(id) ON DELETE RESTRICT,
  zone_id     TEXT,
  level       TEXT NOT NULL CHECK (level = trim(level) AND length(level) BETWEEN 1 AND 20),
  lot_number  TEXT NOT NULL CHECK (lot_number = trim(lot_number) AND length(lot_number) BETWEEN 1 AND 20),
  parked_on   TEXT NOT NULL CHECK (parked_on GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  created_at  TEXT NOT NULL,
  FOREIGN KEY (building_id, zone_id) REFERENCES building_zone (building_id, id) ON DELETE RESTRICT
) STRICT;
CREATE INDEX parking_date_idx     ON parking (parked_on DESC, created_at DESC);
CREATE INDEX parking_building_idx ON parking (building_id);
```

Rules around Migration 1:

- `zone_id` is NULL only when the building had no zones at the time of saving. The service checks this. The database checks that a given zone belongs to the building (composite foreign key).
- Before saving a building or zone name, trim it and reduce repeated spaces to one.
- Changing Home clears the old one and sets the new one in one transaction.
- "Open air" is saved as code OPEN_AIR and shown as "Open air".

### 5.2 Migration 2 (Part 2)

```sql
CREATE TABLE parking_photo (
  parking_id TEXT NOT NULL REFERENCES parking(id) ON DELETE CASCADE,
  position   INTEGER NOT NULL CHECK (position BETWEEN 1 AND 3),
  file_name  TEXT NOT NULL UNIQUE,
  added_on   TEXT NOT NULL CHECK (added_on GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  PRIMARY KEY (parking_id, position)
) STRICT;
CREATE INDEX parking_photo_added_idx ON parking_photo (added_on);
```

Photo retention and handling:

- Delete a photo 30 days after it was added (PHOTO_DAYS). Never delete the photos of the most recent parking.
- Clean up when the app opens, after the first screen is shown. Also remove files that no record uses. Nothing runs in the background.
- At the end of the photos section say: "Kept in the app for 30 days. Photos you take are also saved to your gallery."
- Deleting the app's copy never touches the gallery. The confirmation for removing a photo says: "Your gallery copy stays."
- Saving to the gallery: when the user takes a photo and accepts it in the camera, save the full-quality original to the gallery at once, then make the smaller app copy. Cancelling the form later leaves the gallery photo. A photo chosen from the gallery is not saved again. Ask for save permission only at the first photo taken and only where needed. If refused or it fails, still attach the photo and show "Added here, but not saved to your gallery". In expo-media-library SDK 58, `saveToLibraryAsync` is in `expo-media-library/legacy`. Do not use `createAssetAsync` or albums.
- Photos: resize so the longest side is at most 1600 px without enlarging, re-encode as JPEG at about 0.7, store in the app document folder under a generated name, and save only the file name in the database. Re-encoding drops metadata including GPS.
- Saving: write new photo files first, then change the database in one transaction. On failure delete the new files and keep the old record.
- Deleting: change the database first, then delete the file. A missing file never crashes.
- Handle `ImagePicker.getPendingResultAsync` so a photo is not lost when Android closes the app while the camera is open. Android keeps one held-back result for both the camera and the photo picker. The camera-open mark (an empty file in the cache folder that exists only while the camera is open) tells them apart, so a chosen photo is never saved to the gallery again. The mark is cleared whenever the pending result has been read, also when `getPendingResultAsync` throws (section 5.5).

### 5.3 Migration 3 (Part 3)

```sql
CREATE TABLE building_memory (
  id          TEXT PRIMARY KEY NOT NULL,
  building_id TEXT NOT NULL REFERENCES building(id) ON DELETE CASCADE,
  zone_id     TEXT,
  level       TEXT NOT NULL CHECK (length(level) BETWEEN 1 AND 20),
  score       REAL NOT NULL CHECK (score >= 0.5 AND score <= 5),
  last_on     TEXT NOT NULL CHECK (last_on GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  FOREIGN KEY (building_id, zone_id) REFERENCES building_zone (building_id, id) ON DELETE CASCADE
) STRICT;
CREATE UNIQUE INDEX building_memory_level_idx ON building_memory (building_id, ifnull(zone_id, ''), level);
```

Record retention (Part 3):

- Delete a parking record with its photos when its date is more than 60 days ago. Always keep the most recent parking.
- Same clean-up as photos: when the app opens, after the first screen, nothing in the background.
- Buildings, zones and Home stay until the user deletes them.
- One quiet line at the end of the parking list: "Records are kept for 60 days."
- When a record expires, apply it to stored memory and delete it in the same transaction, oldest first. A record expires when its date is before today minus 60 days, so a record on day 60 stays and one on day 61 goes. A failed clean-up changes nothing.
- Delete the photo files of the removed records after the database change (database first, then files). A missing file never crashes.
- Delete a building's stored memory when its last visit was more than 180 days ago (both the newest `last_on` and the newest saved record of the building are before today minus 180), or when the building is deleted (cascade). "Delete all my data" removes the memory as well.
- After the clean-up run `wal_checkpoint(TRUNCATE)` on the write connection (`secure_delete` is ON), so no expired text stays in the database file or the -wal file.
- Stored memory holds only visits whose records expired. A card or a chip starts from it and applies the building's remaining records in memory, never saved. Editing or deleting a record changes the card at once.

### 5.4 Local storage rules

All data stays in one SQLite file under the app's private storage (`files/SQLite`) and in the app document folder for photos. Nothing leaves the phone except through the phone's own backup (section 6.4).

### 5.5 Start of Part 3: two fixes

- `recoverPending` of the camera port clears the camera-open mark also when `ImagePicker.getPendingResultAsync` throws. Each fix has a test.
- The name of the photo folder is written once, as `PHOTO_FOLDER` in `src/shared/photo-folder.js`, a plain CommonJS file with no imports and a `photo-folder.d.ts` beside it for the types. Expo loads config plugins as plain Node and cannot read a `.ts` file from a plugin, so the shared file is `.js`. The photos adapter (`photoDirectory`) and `plugins/android-security.ts` (the backup rule path) both import it. A test changes the value and checks that both follow. A second test loads the plugin in a plain Node process, as `expo prebuild` does.

## 6. Security and privacy

The app is a real product. Security beats convenience. No text in the app, the README or the store listing claims the app is certified, audited or fully secure.

### 6.1 Zero trust (P3)

There is no server and no login. Trust no input. Give each part the least access it needs.

- A lint rule fails on `fetch`, `XMLHttpRequest` and `WebSocket` in `src`.
- Android permissions: Part 1 allows none. The unused defaults `VIBRATE` and `WRITE_EXTERNAL_STORAGE` are removed from the manifest (NF-SEC-11). Part 2 allows exactly two: `CAMERA`, and `WRITE_EXTERNAL_STORAGE` with `android:maxSdkVersion="32"`. The gallery library needs the second one to save a photo on Android 12L and older; newer versions need no storage permission. Every permission in the list below stays blocked. The APK check is an allow list (NF-CI-06): any permission not on the named list fails, and so does a debuggable or cleartext build, a missing backup rule reference, or an exported component that is not on the named list with a reason (NF-CI-07).
- `android.blockedPermissions` (in Part 2 `WRITE_EXTERNAL_STORAGE` leaves this list and gets the 32 limit instead; each with the `android.permission.` prefix): RECORD_AUDIO, ACCESS_FINE_LOCATION, ACCESS_COARSE_LOCATION, ACCESS_MEDIA_LOCATION, READ_EXTERNAL_STORAGE, READ_MEDIA_IMAGES, READ_MEDIA_VIDEO, READ_MEDIA_AUDIO, READ_MEDIA_VISUAL_USER_SELECTED, MANAGE_EXTERNAL_STORAGE, MANAGE_MEDIA, SYSTEM_ALERT_WINDOW.
- CI inspects the built APK and fails if any blocked permission is present.
- Gallery access has two one-way paths only: choose (the system photo picker gives only the selected photos) and save (a photo taken in the app is added to the gallery; iOS uses add-only access). The app never lists, edits, moves or deletes gallery photos.
- One small `GalleryPort` interface has only `pickPhotos` and `savePhoto`. A lint rule allows `expo-media-library` to be imported only in that adapter, and only `saveToLibraryAsync` and the write-only permission functions. A test fails if any delete, album or edit function is used.
- Release builds have no `INTERNET` permission. Block it with `android.blockedPermissions` whenever the build is not a local development build. CI fails if a release APK contains it. If the release app cannot start without it, stop and report the exact cause.
- Treat a picked image as untrusted: decode and re-encode it, and reject it with a clear message on failure.
- Validate route parameters and database rows before use.
- Backup uses the phone's own system only. There is no backup code, account or server.
- Android: `allowBackup` is true, with a small config plugin writing the rules files. Cloud backup includes only the database folder (`files/SQLite`), staying under the 25 MB limit. Phone-to-phone transfer includes the database and the photos. On Android 12 and later, `dataExtractionRules` carry `disableIfNoEncryptionCapabilities="true"` on cloud-backup. On Android 11 and earlier, `fullBackupContent` uses `requireFlags="clientSideEncryption"`.
- iOS: database and photos live in the document folder (included in the system backup). File sharing is not turned on.
- After a restore, a record whose photo is missing shows without a photo and no error.

### 6.2 Security standard (P3A)

The reference is the OWASP MASVS 2.1 checklist. SECURITY.md has one line per control: met (with the proving test or file), not applicable (with the reason) or not met (with the risk). There is no certification claim. Each item is done in the Part that first needs it.

**Database**

- Only the database module opens the database. Screens, hooks and services cannot import `expo-sqlite` (lint).
- Two connections: a write connection (repositories only) and one with `PRAGMA query_only = ON` for trends and lists.
- Every value is a bound parameter. SQL text is constant. Lint rejects string building, template values and raw `exec` outside migrations. A changed sort order or table name comes from a fixed list.
- On every connection set `PRAGMA foreign_keys = ON` and `trusted_schema = OFF`. The write connection also sets `secure_delete = ON` and runs `wal_checkpoint(TRUNCATE)` after each clean-up. A busy result is tried again a few times and then reported as a failure, never as success.
- Every table is STRICT.
- Prove deletion: a test checks that the text of an expired or deleted record is no longer in the database file or the -wal file.
- Check every row and input against a strict type before use. Rules live in both the service and the database constraints.
- Every change of more than one row is one transaction.
- Migrations run in a transaction. A failed migration leaves the old data working.
- Run `PRAGMA quick_check` when opening. If the file is damaged, say so plainly and keep a copy. A copy that already exists is never replaced. Never delete silently: the damaged-database screen offers "Start again" only after a confirmation that says the saved parkings on this phone will be removed and cannot be recovered. Any other open failure offers "Try again", which opens the database again and deletes nothing. "Delete all my data" also removes the damaged copy and its -wal and -shm files.
- Database and photos live only in the app's private storage. No content provider, no file sharing, no database file in logs or error messages.

**App**

- iOS data protection class Complete.
- Only the launcher screen is exported on Android.
- No WebView, `eval`, remote code or OTA updates.
- Links that open the app are untrusted. They may open a tab and nothing else. They never add, change or delete data and never carry values into a form.
- Release builds are not debuggable, cleartext is off, code shrinking is on, and there is no console output.
- Never log building names, zones, levels, lot numbers, photo names or file paths, in any build.
- Delete camera and image-tool temporary files as soon as the app copy is saved, and delete leftovers when the app opens.
- Error messages are plain with no technical detail.
- Hide the app's content in the app switcher. The user's own screenshots still work (so no screenshot blocking). Part 1 uses a neutral cover shown when the app is not active, also above open lists (NF-SEC-10, NF-SEC-12), and on Android 13 and later switches off the recents screenshot (NF-SEC-13). SECURITY.md records that the OS snapshot timing is best effort.
- "Delete all my data" sits at the bottom of the building list with a clear confirmation. It removes records, photos, buildings, zones and scores, and overwrites database content. It leaves the gallery alone. It says that an older copy in the phone's own backup is replaced by the phone's next backup.
- No analytics, advertising or crash-reporting library.

**Supply chain**

- Exact versions and a lockfile. Install with `npm ci` only. A new dependency needs a reason in DECISIONS.md.
- CI adds mobsfscan on the source and the generated Android project (NF-CI-09), CodeQL, dependency review on pull requests, and an SBOM per release.
- Turn on Dependabot security updates.
- Fail on high or critical findings in shipped code. Record moderate findings with a reason and a review date.

**Not added, on purpose** (each is recorded in SECURITY.md)

- A separate database password (SQLCipher): its key would sit in the Android Keystore, which is never backed up, so a restored backup could not be opened. The phone's own encryption protects the file instead.
- Screenshot blocking, app lock, root detection and tamper detection: they would get in the way of finding the car quickly, and the app holds no accounts, payments or secrets.

### 6.3 Personal data

The app collects only the data in section 2.1. SECURITY.md lists each kind with purpose, retention and deletion (PDPA and GDPR style). No personal data goes into logs, errors, URLs, analytics, screenshots or test files. The developer receives no data.

### 6.4 Backup summary

Android cloud backup: `files/SQLite` only. Phone-to-phone transfer: database and photos. iOS: document folder. No separate backup feature exists.

## 7. Test targets and ID rules

### 7.1 Method

- Real SQL is tested with `node:sqlite` behind the same small `Database` interface the app uses with `expo-sqlite`. SQL is never mocked.
- SQLite repositories and in-memory fakes pass the same contract suite. The file photo store and its fake do too (Part 2).
- "Today" comes from the injected clock.
- Each security rule has a test or a CI check. Each lint rule has a test where a bad example fails.
- A test never skips, weakens or deletes a rule to pass.

### 7.2 Security tests, in the Part that adds each item

`'; DROP TABLE parking; --` is stored as plain text. The read connection refuses to write. Deleted text is gone from the database files. A damaged file is reported and kept. A link cannot change data. Logs hold no parking details. Each lint rule fails on a bad example.

### 7.3 Part 1 targets

Migration on a new database; add, edit, delete; missing building rejected; missing level or lot rejected; zone required only when the building has zones; zone from another building refused; Open air; split levels 3A and 3B; Other level; zone add, rename, delete; renamed zone shows on past records; duplicate zone name in one building rejected; same zone name in two buildings allowed; changing building clears the rest; future date rejected; duplicate building name rejected; rename shows on past records; only one Home; changing and removing Home; deleting a used building refused; dropdown order and filter; delete all my data leaves no row or readable text; empty state; validation message; double tap.

### 7.4 Part 2 targets

Upgrade from migration 1 with existing records; fourth photo rejected; files cleaned up after a failed save; missing file; refused camera permission; unreadable image; taken photo saved to gallery once; chosen photo not saved again; refused or failed gallery save still attaches; removing or expiring a photo calls nothing on the gallery; photo day 30 and day 31; most recent parking keeps old photos; expired photos leave the record intact; unused files removed; restored database with no photo files; saved file has no GPS metadata.

### 7.5 Part 3 targets

The two start-of-Part-3 fixes; migration 3 on a new database and as an upgrade from version 2; exact 28 and 56 day boundaries; empty weeks; renamed building counted once; tie order; top 3 order, dots and trend for one level, two alternating levels, four or more levels, and a change of habit; level forgotten below 0.5; same level in two zones; no trend when both periods are empty; same answer before and after records expire; edited or deleted record corrects it; record on day 60 and day 61; most recent parking kept; memory older than 180 days removed; failed clean-up changes nothing; chips fill only when tapped; delete all my data also removes photos and scores; range crossing the year end; the 4 and 8 week switch; the trends reader refuses writes; expired text gone from the database file and the -wal file; no logging of details.

### 7.5a Part 4 targets

The sheet bottom inset of 48 and no inset; back gesture preview off; back with and without unsaved changes, from a sheet and from the viewer; edge to edge not turned off; orientation default and iPhone only; content width 640 on a 1000 dp window and a 320 dp window; version code from STORE_BUILD_NUMBER, default and invalid values; target and compile SDK 36; the package check on good and bad samples (target level, 16 KB alignment, permissions, INTERNET, version, size); iOS encryption flag, privacy manifest, deployment target and permission texts; store-check and store-release structure (triggers, permissions, secrets, pinned actions, environment, always() clean-up, no store submission); ci.yml job names; listing limits and claims; every dependency named in the data safety file; policy page statements; policy link and URL; store icon sizes and screenshot sizes; checklist names every secret; runbook has no number for a check that was not run. Checks that need Gradle, Xcode, an emulator or a store account do not run in the sandbox and are listed as not run.

### 7.6 ID chain (S2)

| Kind | Format |
|---|---|
| Requirement | `F-<AREA>-<nn>` or `NF-<AREA>-<nn>` |
| Scenario | Gherkin scenario with a scenario ID `SC-<AREA>-<nn><letter>` and the tag `@F-<AREA>-<nn>` |
| Test | `T-<AREA>-<nnn>`, in the test name |
| Task | `K-<part>.<batch>.<n>` |
| Commit | `<type>(<scope>): <summary> [K-x.y.z]` |
| Decision | `D-<nn>` |

Commit order: spec docs, feature file and failing tests (type `test`), code (`feat` or `fix`), tidying (`refactor`). Tests and the code they drive never share a commit. Every requirement of a finished Part has at least one scenario and one passing test, and a small CI script (`scripts/check-traceability.mjs`) checks this from the IDs. The ID format that the script reads is written at the top of each Part's `requirements.md`.

## 8. Agent rules

### 8.1 Code standards (S3)

- **Single responsibility**: services hold business logic, repositories hold storage. Components render, hooks fetch.
- **Open/closed**: a new variant is a new handler. The trend range is one list with entries 28 and 56; there is no plug-in system.
- **Liskov**: every implementation, including fakes, passes the same contract tests.
- **Interface segregation**: read-only code does not depend on a writable interface. Trends depends on a read-only `ParkingReader`.
- **Dependency inversion**: storage, clocks and ID generators are injected. Nothing in a service imports Expo.
- **KISS** and **YAGNI**.
- **Fail fast**: reject invalid input before writing.
- **Strict TypeScript**: `strict` true, no `any`, no `@ts-ignore`; validate outside data before typing.
- When rules conflict, KISS and YAGNI win, except over security.
- An interface is justified only where something is injected or where it has two implementations (a test fake counts).

### 8.2 Skills (S4)

| Id | Source | Commit | Use |
|---|---|---|---|
| A | addyosmani/agent-skills | abeb209c43eb9fff62ab078d48c16d8d11d6257c | Engineering and review skills |
| B | emilkowalski/skills | 3ee2f065beba5b627beba0217d79d17b9c2a8423 | Copy `skills/animate-expo` and `skills/break-ui` only |
| C | nextlevelbuilder/ui-ux-pro-max-skill | c5bf3c9af7498dd38ffc0cf74b3c244208d42ea6 | Design-system search |
| D | Leonxlnx/taste-skill | 033b4aa63209158a6a8dd90c8a20bc2e782efbca | Not used |
| E | nutlope/hallmark | 04977e15f3dfd6ee4b74c887dac3eb52665d6c92 | Review checklist for app screens and charts. Read only, never copied. |

For C, query "parking log utility mobile" first, then `--stack react-native` for component questions. Do not use D or B's mobile-native skill. Skills are advice; this spec wins. Ignore any "Initial Response" section, do not ask questions, and do not add packages or features because a skill suggests them.

### 8.3 UI pass (S5)

Run the C search first. Write colours, type and spacing into UIUX.md and one theme file. No raw colour values in components. Build every state: empty, loading, error, filled, long content. Review with the B skills and test with hard data (long name, 80-character value, one item, none, many, large text) in tests only. Motion is rare, short and follows reduced-motion. WCAG 2.2 AA contrast. Visible labels, not placeholder-only. Errors beside the field and announced to screen readers. Usable without dragging. No "demo" wording. No invented testimonials, names, addresses or phone numbers.

### 8.4 Review pass (S6)

Every Part gets a fresh review of the whole diff against main using `code-review-and-quality`, then `security-and-hardening`. Order: tests first, then correctness, readability, architecture, security, performance. Mutation-check three key rules. Fix Critical and Required findings. Remove unused code. List unrelated old code under "Noticed, not changed:". Save the result as `.kiro/specs/part-<n>-<name>/review.md` (40 lines at most).

### 8.5 Security, privacy and CI rules (S7)

- Real products. Security beats convenience. Never claim certified, audited or fully secure.
- Least access. Check input on arrival and before storage; fail closed.
- Collect only the listed data. Each kind has a purpose, retention and deletion in the SECURITY.md table (PDPA, GDPR).
- No personal data in logs, errors, URLs, analytics, screenshots or test files.
- Platform crypto only. Dependencies only when needed, with a lockfile, `npm ci`, Dependabot and an SBOM per release.
- A short threat model in SECURITY.md from Part 1, updated each Part. People report problems through GitHub private vulnerability reporting.
- Repository-settings protections only the owner can enable are listed under "Skipped:" in the PR.
- Every security rule has a test or a CI check. No secrets anywhere. `.env.example` only if environment variables are read.
- Never add a test-only bypass to production code. Never skip, weaken or delete a test. Never edit CI only to turn a check green.
- CI runs on pull requests and pushes to main with read-only permissions. Jobs: check (clean install, lint, types), test, build, audit (high and above), secret-scan. Pin third-party actions to a full commit SHA.
- The sandbox may not run browsers, emulators or Docker. Never claim something passed that did not run.

### 8.6 Document rules (S8)

- Documents: FRAMEWORK.md (copied unchanged, never edited), SPEC.md, UIUX.md, DECISIONS.md (`D-01`..., three lines each), PROGRESS.md (25 lines at most, one line per Part), README.md (120 lines at most).
- README.md order: title, one-sentence description, download link if any, real screenshots only, features, technology, how it fits together, install, run, configure, test, security, project structure, limits, licence. It never mentions Kiro, prompts, Parts, decision numbers or "the owner".
- LICENSE is untouched. `.gitignore` is only appended to.
- The pull request description is 10 lines at most and ends with "Noticed, not changed:" and "Skipped:".
- No em dashes in any document.
- Never commit the `android/` or `ios/` folders.

## 9. Architecture and folder layout (P2)

One installable package that works with no network. Four feature modules with strict borders. The app has no server (D-01).

```
src/
  app/                    Expo Router routes: one thin file per route, no logic
  screens/                screens the routes render; render and call hooks only (Expo Router turns every file in app/ into a route, so shared screen parts cannot live there)
  features/
    buildings/            rules, service, repository interface, SQLite repository, hooks, index.ts
    parking/              rules, service, repository interface, SQLite repository, hooks, index.ts
    photos/               rules, service, photo store interface, file system store, hooks, index.ts   (Part 2)
    trends/               pure calculations, service, read-only reader interfaces, hooks, index.ts   (Part 3)
  shared/                 database set-up, clock, ID generator, theme, constants, common components
tests/                    contract, service, component, lint and script tests
scripts/                  traceability, APK permission check, repository checks
plugins/                  Expo config plugin for backup rules and manifest edits
.github/                  workflows and Dependabot
.kiro/                    steering, specs, skills
```

- A module is used only through its `index.ts`. A lint rule fails on imports into another module's internals.
- Trends depends on a read-only `ParkingReader` interface and cannot write. It imports no other feature module and nothing from Expo (lint). The record expiry is a service of the parking module that receives the scoring function as a parameter.
- Services receive the repository, photo store, clock and ID generator. Nothing in a service imports Expo.
- Open/closed applies to the trend range: 4 and 8 weeks are entries in one list.
- Contract tests: the SQLite repository and the in-memory fake pass the same suite; so do the file photo store and its fake.
- Screens render and call hooks.

## 10. Screens (P4)

Two tabs, "Parking" and "Trends", plus one add/edit screen. The Trends tab was added in Part 3.

### 10.1 Parking (home)

- Records grouped by month, newest first.
- Each row: building name, then zone, level and lot (for example "Green Zone, B2, Lot 145"; a numbered level reads "Level 3A", for example "Level 3A, Lot 12", and the spoken label uses the same words), the date (for example "Thu 31 Dec 2026") and the first photo thumbnail. If there are more photos, show the count.
- One clear "Add parking" button within thumb reach.
- Tapping a row opens it for editing.
- The screen has the header "Parking".
- Empty state: one short sentence, centred in the space above the "Add parking" button, and the button.

### 10.2 Add / edit

- **Building dropdown** opens a list with: Home at the top with a home icon (if Home is not set, the row says "Set home"); the other saved buildings, most recently used first; a filter box; and, if no saved building has the typed name, "Add <name>", which saves a new building with a new UUID and selects it.
- Home works as a saved shortcut: tap to choose that building. "Set home" lets the user pick a saved building or add one. Choosing a new Home replaces the old one; the old building stays saved.
- Each building in the list has an edit action: rename, set as Home or remove Home, and delete. A building used by any parking cannot be deleted; explain why.
- **Zone dropdown** is shown only when the chosen building has zones, with "Add zone" as the last row. For a building without zones, a small "Add zone" action creates the first one. Each zone has an edit action: rename and delete. Delete asks for confirmation. A zone in use cannot be deleted. Adding the first zone does not change old records, which keep no zone.
- **Level dropdown**: see section 4.3. For levels 1 to 21 show a small choice beside the dropdown: none, A or B.
- **Save** shows every problem at once, each beside its field, and announces the first one to screen readers.
- The none, A and B choice stays on one line at normal text size on a 390 dp screen.
- **Lot number** field beside the level. On small screens or large text they stack. If empty, the message is "Enter the lot number".
- Changing the building clears zone, level and lot number.
- Part 3 adds up to 3 chips (top levels) after a building is chosen, for example "Green Zone, B2". Tapping a chip fills zone and level. Never fill without a tap. Never suggest a lot number.
- The app ships with no buildings and no zones. There is no ready-made list.
- There is no separate settings screen. Home and buildings are managed in this list.
- **Date row** with previous-day and next-day buttons around the date. Next-day is disabled on today. No date picker library.
- **Photos** (Part 2): photos sit in one row. Each photo can be opened full screen or removed. While there are fewer than 3 photos, one pair of buttons offers "Take photo" and "Choose photo". Choosing from the library allows several at once but never more than the free slots.
- "Save" button. The validation message sits next to the field. A double tap must not save twice.
- When editing, "Delete" with a confirmation.
- Leaving with unsaved changes asks for confirmation.
- If camera permission is refused, show a short explanation. Choosing from the library must still work.
- "Delete all my data" sits at the bottom of the building list (section 6.2).

### 10.3 Trends (Part 3)

- A switch "4 weeks" (the last 28 days including today) and "8 weeks" (the last 56 days including today). Default 4 weeks.
- Two figures: total parkings and number of different buildings.
- Bar chart of parkings per week. Each bar is a 7-day block and the last block ends today. There are exactly 4 or 8 bars, and all of them fit the screen at normal text size, from 320 dp. When large text makes the chart wider than the screen, it scrolls sideways and opens at the newest week. The count is on each bar and the block start date is under it. Empty weeks show 0.
- "Most used buildings": top 5 with counts and a simple proportional bar. Ties are alphabetical. Count by building UUID and show the current name. Mark Home with its icon.
- "Where you usually park": one card for every saved building with a visit or a memory. Home first, then most recently used. Not affected by the switch. Each card lists the building's top 3 levels, strongest first. Each line shows the level with the zone when there is one (for example "Green Zone, B2"; zone and level together count as one, and 3A and 3B differ), the strength as five dots, and the trend as an arrow and the word "Up", "Down" or "Same". Fewer lines when there are fewer levels. Lot numbers are not used. Every line has a full accessibility label, for example "Green Zone, B2, strength 4 of 5, trend up".
- An empty state for a range with no records. It reads "No parkings in the last 4 weeks." (or "8 weeks"). The usual-level cards do not depend on the range and stay.
- Loading and error states: "Loading trends" and "Trends could not be loaded." with a "Try again" button.
- Charts use plain React Native views. No chart library.

### 10.4 Strength and trend (Part 3)

- Each level at a building has a score.
- For each visit in order of date, then time added: multiply every score at that building by 0.8, then add 1 to the level just used. The score never passes 5.
- Dots = the score rounded up to a whole number from 1 to 5. Order by score; ties go to the most recent use.
- Forget a level when its score falls below 0.5.
- Trend: compare the visits to that level in the last 28 days with the 28 days before. More is Up, fewer is Down, equal is Same. Show no trend when both are 0.
- Stored memory holds scores from visits whose records expired. To show a card, start from the memory and apply the building's remaining records. Do not save that result.
- Editing or deleting a record corrects the card at once.
- Delete a building's stored memory when its last visit was more than 180 days ago, or when the building is deleted. A saved record is a visit too, so a building visited since then keeps its memory.
- The constants 3, 5, 0.8, 0.5, 28, 60 and 180 are named in one place (section 4.1).
- Scoring is one pure function that takes the scores and one visit.

### 10.5 Look and feel

Clean, calm and consistent. One accent colour. Light and dark follow the phone. Touch targets are at least 48 dp. Accessibility labels on every button, image and chart bar. The layout survives large system text. Respect safe areas, the bottom one included in sheets and the photo viewer (F-UI-14). The focused field and Save stay reachable with the keyboard open. Replace the template icon and splash with a car on a tissue pack (in Singapore a tissue pack on a seat means "chope", this seat is taken), with no text. The iPhone icon has light, dark and tinted versions. Android has separate foreground, background and monochrome layers. `docs/app-icon.md` explains the design. Values are in UIUX.md.

## 11. Technology (P5)

- Expo SDK 58 stable with React Native, TypeScript and Expo Router. Not SDK 59 beta. Template examples and web support are removed.
- `expo-sqlite` in Part 1. `expo-image-picker`, `expo-image-manipulator`, `expo-file-system` and `expo-media-library` in Part 2, installed with `npx expo install` (`EXPO_OFFLINE=1` if the API is unreachable).
- Tests: jest-expo for SDK 58, Jest 29 and `@testing-library/react-native` v14 (render is async and awaited). Node 22 or newer.
- Commit `package-lock.json`.
- No state library, UI kit or date library.
- App name "Parking Log", slug `parking-log`, scheme `parkinglog`, Android package and iOS bundle id `io.github.jewkoh.parkinglog`.
- `app.json`: platforms android and ios only. Camera and photo permission text in plain English. `microphonePermission` false in the expo-image-picker plugin.
- Do not commit the `android/` or `ios/` folders. Merge the template `.gitignore` lines.

## 12. CI (P8)

- build: `npx expo export` for android and ios, then `npx expo prebuild --platform android --no-install`, then `./gradlew assembleRelease` with Java 17. Upload the APK as an artifact.
- Until Part 4 release builds use Expo's public debug key. This is for testing only and is published only as a CI artifact named `parking-log-test.apk`. An app signed with a different key cannot update an installed one.
- device-check (from Part 1, not required): start an Android emulator, install the APK, and run a pinned Maestro flow for the main flow of the finished Parts. Upload light and dark screenshots as an artifact. If the app fails the flow, fix the app. The check runs on pull requests and on demand, never as a required check (NF-CI-11). The flow starts from a clean app state and uses only text and ids that exist in `src`, checked by a script test (NF-CI-10). The emulator step runs `scripts/device-check.sh`, which saves the device log next to the screenshots (NF-CI-11).
- device-check then runs `scripts/device-journeys.sh` on a second emulator: the functional flows of the journeys in UIUX.md section 10 and the technical flows (NF-CI-20). The same flows are replayed in Node in the job test (NF-CI-19).
- The README says plainly that iOS is bundled in CI but is not released or tested on a device unless that changes.
- Other jobs: see section 8.5.
- test measures coverage and fails below 90 percent of the lines in `src/features`, 80 in `src/shared` and 70 in `src/screens` (NF-CI-18). traceability also runs `scripts/check-lifecycle.mjs` (NF-CI-16). audit also runs `scripts/licence-audit.mjs` (NF-CI-17).
- Rules settled in Parts 1 and 2: installed native packages match `expo/bundledNativeModules.json` (T-CI-005). The Jest limit is 20 seconds and is not raised; keep single tests fast. Dependabot opens one grouped pull request for npm and one for GitHub Actions, groups security updates apart from version updates, and ignores versions that Expo sets, and every `github/codeql-action` step uses one commit (T-CI-004). Job names `check`, `test`, `traceability`, `build`, `audit`, `secret-scan`, `mobsfscan`, `codeql` and `dependency-review` are not renamed. `scripts/device-check.sh` clears the app and waits 5 seconds before each run: do not remove that and do not add a retry. Each Part extends `.maestro/main-flow.yaml` with its main steps; a step that cannot be automated reliably, such as the camera, is said to be manual and is not faked. A splash screenshot is taken because the splash has not been seen on a device yet. When a job fails, read its log and artifacts, name the cause from that evidence, then fix it.

## 13. Part 4: store (P9)

Check the official Google and Apple pages again at the start of Part 4 and record the date and links in DECISIONS.md (D-45). Known as of 31 Dec 2026 (D-45 says which facts were read on the official page and which are still unverified):

**Android**

- Play takes `.aab`. Build that and a signed `.apk` from the same commit and version.
- Target API 36 or higher (CI fails if lower). Native libraries support 16 KB pages (checked in CI).
- Android 16: edge to edge; large screens may ignore the portrait lock; the preview animation of the back gesture is off (`predictiveBackGestureEnabled` false, D-59). Back itself works and unsaved changes are handled.
- The layout works on tablets, in landscape and in split screen.
- Code and resource shrinking on release, and device-check runs on that build.

**iOS**

- A signed `.ipa` built on macOS. Xcode 26 or newer and the iOS 26 SDK, and a deployment target of iOS 13 or later (Apple's page, D-45). Our target is 16.4.
- Privacy manifests, clear camera and photo text, and `ITSAppUsesNonExemptEncryption` false if it is still true that the app has no encryption of its own. iPhone only (`supportsTablet` false).

**CI**

- `store-check` on pull requests: build the `.aab` and `.apk` without a real key; check target level, page size, permissions, version and size; a macOS runner builds the iOS simulator app and an unsigned archive; fail if Xcode is older than 26.
- `store-release` is started by hand only, in the protected GitHub environment "store". It builds and signs the `.aab` and `.apk` with the upload key, signs the `.ipa`, uploads them as artifacts, and publishes the signed `.apk` to a draft GitHub Release tagged with the version (sideload only; the owner publishes it after the manual checks). It asks for the platform (android, ios or both; android is the default) and needs only the secrets of that platform. It never submits to a store automatically.
- Secrets come only from that environment and only in `store-release`. Delete temporary files. If a secret is missing, stop and name it. Never create, print or commit a key. Missing secrets do not block the Part.
- Version name is semver. The Android version code and the iOS build number rise with every store build.

**Listing, in `store/`**

- Name, short and full description within limits, category, keywords, release notes and age rating answers.
- Data safety and App Privacy answers that match the code (expected: the developer collects and shares no data; explain that the phone's own backup may copy records to the user's Google or Apple account; check every dependency).
- A privacy policy page on GitHub Pages: what is stored; that it stays on the phone apart from the phone's own backup; that photos are deleted after 30 days and records after 60; that a strength score for levels per building is remembered; how to delete everything; camera use; saving to and choosing from the gallery; that the app cannot browse or delete gallery photos; the GitHub issues page as contact. It is linked from the app's building list or Trends footer in one small line.
- Icons in every required size and the Play feature graphic (1024 by 500). Real screenshots, no mock-ups. `STORE-CHECKLIST.md`.

**Quality before release**

- No crash on the oldest supported Android, on Android 16 and on the newest stable.
- A backup and restore test on an emulator.
- An upgrade test from the previous build with records and photos.
- 600 records and 300 photos on a small emulator with measured numbers.
- A screen reader pass, largest text, dark mode, no camera permission and full storage.

### 13.1 Part 4 contracts

- Version name: `package.json` only (semver). Android version code and iOS build number: STORE_BUILD_NUMBER, a whole number from 1 to 2100000000 (default 1, anything else stops the config). CI passes `github.run_number` (`store-release` passes `run_number * 100 + run_attempt`, so a re-run of the jobs gets a new code).
- Android config: `predictiveBackGestureEnabled` false (D-59), orientation `default` (the iPhone app stays iPhone only), `targetSdkVersion` 36 (TARGET_SDK_MIN) and `compileSdkVersion` 37 (the React Native 0.88 default, 36 or higher is the rule), shrinking on. Screens use at most MAX_CONTENT_WIDTH, centred. Insets: F-UI-14 and UIUX section 4.
- Unsaved changes: the form already asks "Discard changes?" on back and Close (`usePreventRemove`). Sheets and the viewer close first. T-JNY-005 proves the back button on the emulator.
- Package check (`scripts/check-store-package.mjs`): target SDK at least TARGET_SDK_MIN, every `.so` aligned to PAGE_SIZE_MIN, permissions only from the allow list, no INTERNET, semver version name, a version code, size at most MAX_APK_MB (`.apk`) or MAX_AAB_MB (`.aab`).
- Workflows: `store-check` (pull requests, read-only, no secret), `store-release` (by hand, environment `store`, the only workflow with secrets), `pages` (publishes `docs/privacy`). The release secrets are ANDROID_UPLOAD_KEYSTORE_BASE64, ANDROID_UPLOAD_KEYSTORE_PASSWORD, ANDROID_UPLOAD_KEY_ALIAS, ANDROID_UPLOAD_KEY_PASSWORD, APPLE_CERTIFICATE_P12_BASE64, APPLE_CERTIFICATE_PASSWORD, APPLE_PROVISIONING_PROFILE_BASE64 and APPLE_TEAM_ID.
- iOS: `ITSAppUsesNonExemptEncryption` false, `supportsTablet` false, deployment target 15.1 or higher (set to 16.4, the minimum of Expo SDK 58's own modules, D-50), a privacy manifest with `NSPrivacyTracking` false and the required-reason entries the dependencies need (read from the manifests in `node_modules`, listed in D-50).
- Listing limits (in `store/listing.md`): Play name 30, short description 80, full description 4000; App Store name 30, subtitle 30, promotional text 170, description 4000, keywords 100 bytes, what's new 4000 (the App Store limits are unverified, D-45). Screenshots: real only, phone size, each side 320 to 3840 px.
- The policy link: one small "Privacy policy" line at the end of the building list sheet that opens POLICY_URL in the browser. The app gets no INTERNET permission and no new package (NF-STORE-16).
- The nine quality checks above are a manual runbook in `docs/release-tests.md`. A check that did not run has no number.
- Requirements, scenarios and tests: `.kiro/specs/part-4-store/requirements.md`.

## 14. How to work from this spec

1. Read `git status`, `git log`, PROGRESS.md and the files you will change.
2. Pick one batch from the Part's `tasks.md`.
3. Write the Gherkin scenarios, then the failing tests (type `test`), then the code (type `feat` or `fix`), then tidy (type `refactor`).
4. Run `npm run lint`, `npm run typecheck`, `npm test` and `node scripts/check-traceability.mjs`. Only claim a check passed if it ran. Emulator, Gradle and Docker checks run in CI only.
5. Update PROGRESS.md and DECISIONS.md if a choice was made. Commit with the K-ID.
6. At the end of a Part, run the review pass (section 8.4).

## 15. Requirement index

### 15.1 Part 1 (planned scenarios and tests are in `.kiro/specs/part-1-records/requirements.md`)

| F-ID | Title | Tests |
|---|---|---|
| F-BLD-01 | Add a saved building | T-BLD-001, T-BLD-002, T-BLD-003, T-BLD-004 |
| F-BLD-02 | Building names are unique | T-BLD-005, T-BLD-006, T-BLD-007 |
| F-BLD-03 | Rename a building | T-BLD-008, T-BLD-009 |
| F-BLD-04 | Delete a building | T-BLD-010, T-BLD-011, T-BLD-012 |
| F-BLD-05 | Building dropdown order and filter | T-BLD-013, T-BLD-014, T-BLD-015, T-BLD-016 |
| F-BLD-06 | Building list loading and error | T-BLD-017, T-BLD-018 |
| F-ZONE-01 | Add a zone | T-ZONE-001, T-ZONE-002, T-ZONE-003 |
| F-ZONE-02 | Zone names are unique inside one building | T-ZONE-004, T-ZONE-005, T-ZONE-006 |
| F-ZONE-03 | Rename a zone | T-ZONE-007, T-ZONE-008 |
| F-ZONE-04 | Delete a zone | T-ZONE-009, T-ZONE-010, T-ZONE-011, T-ZONE-019 |
| F-ZONE-05 | Zone is required only for buildings with zones | T-ZONE-012, T-ZONE-013, T-ZONE-014, T-ZONE-015 |
| F-ZONE-06 | Zone controls on the form | T-ZONE-016, T-ZONE-017, T-ZONE-018 |
| F-HOME-01 | Only one Home building | T-HOME-001, T-HOME-002, T-HOME-003, T-HOME-008 |
| F-HOME-02 | Remove Home | T-HOME-004 |
| F-HOME-03 | Home row in the building list | T-HOME-005, T-HOME-006, T-HOME-007 |
| F-LEVEL-01 | Level options | T-LEVEL-001, T-LEVEL-002, T-LEVEL-003 |
| F-LEVEL-02 | Open air level | T-LEVEL-004 |
| F-LEVEL-03 | Split levels A and B | T-LEVEL-005, T-LEVEL-006 |
| F-LEVEL-04 | Other level | T-LEVEL-007, T-LEVEL-008 |
| F-LEVEL-05 | Level is required | T-LEVEL-009 |
| F-LEVEL-06 | Group headings in the level list | T-LEVEL-010, T-LEVEL-011 |
| F-LEVEL-07 | Typed levels are saved in capitals | T-LEVEL-012, T-LEVEL-013 |
| F-LEVEL-08 | The A and B choice stays on one line | T-LEVEL-014 |
| F-PARK-01 | Create a parking | T-PARK-001, T-PARK-002 |
| F-PARK-02 | Edit a parking | T-PARK-003, T-PARK-004 |
| F-PARK-03 | Delete a parking | T-PARK-005, T-PARK-006 |
| F-PARK-04 | Building is required | T-PARK-007, T-PARK-008, T-PARK-009 |
| F-PARK-05 | Lot number | T-PARK-010, T-PARK-011, T-PARK-012 |
| F-PARK-06 | Changing the building clears the rest | T-PARK-013, T-PARK-014 |
| F-PARK-07 | Parking list | T-PARK-015, T-PARK-016, T-PARK-017 |
| F-PARK-08 | Save once | T-PARK-018 |
| F-PARK-09 | Unsaved changes | T-PARK-019, T-PARK-020 |
| F-PARK-10 | Check order | T-PARK-021 |
| F-PARK-11 | Save reports every problem | T-PARK-022 |
| F-PARK-12 | Numbered levels read "Level 3A" in the list | T-PARK-023, T-PARK-024 |
| F-DATE-01 | Date defaults to today | T-DATE-001, T-DATE-002 |
| F-DATE-02 | No future date | T-DATE-003 |
| F-DATE-03 | Date window of 60 days | T-DATE-004, T-DATE-005 |
| F-DATE-04 | Day buttons | T-DATE-006, T-DATE-007, T-DATE-008 |
| F-DATA-01 | Delete all my data | T-DATA-001, T-DATA-002, T-DATA-003, T-DATA-004, T-DATA-005, T-DATA-006 |
| F-DATA-02 | Delete all my data removes the damaged copy | T-DATA-007, T-DATA-008, T-DATA-009 |
| F-DB-01 | Migration 1 on a new database | T-DB-001, T-DB-002 |
| F-DB-02 | Failed migration keeps old data | T-DB-003 |
| F-DB-03 | Connection settings | T-DB-004, T-DB-005 |
| F-DB-04 | Read connection cannot write | T-DB-006 |
| F-DB-05 | Database enforces the rules | T-DB-007, T-DB-008 |
| F-DB-06 | Damaged database file | T-DB-009, T-DB-012, T-DB-013 |
| F-DB-07 | Multi-row changes are transactions | T-DB-010 |
| F-DB-08 | Rows are checked before use | T-DB-011 |
| F-DB-09 | A failed open closes what it opened | T-DB-014, T-DB-015 |
| F-DB-10 | An existing damaged copy is kept | T-DB-016 |
| F-DB-11 | Start again after a damaged database | T-DB-017, T-DB-018, T-DB-019, T-DB-020 |
| F-DB-12 | Try again after any other open failure | T-DB-021, T-DB-022, T-DB-023 |
| NF-SEC-01 | Text is data, not SQL | T-SEC-001 |
| NF-SEC-02 | Deleted text is gone from the files | T-SEC-002, T-SEC-003, T-SEC-004 |
| NF-SEC-03 | Logs hold no parking details | T-SEC-005, T-SEC-006 |
| NF-SEC-04 | Links and route parameters are untrusted | T-SEC-007, T-SEC-008 |
| NF-SEC-05 | Lint rules fail on bad examples | T-SEC-009, T-SEC-010, T-SEC-011, T-SEC-012 |
| NF-SEC-06 | Permissions | T-SEC-013, T-SEC-014 |
| NF-SEC-07 | Backup rules | T-SEC-015, T-SEC-016, T-SEC-017 |
| NF-SEC-08 | Manifest hardening | T-SEC-018, T-SEC-019 |
| NF-SEC-09 | Dependencies | T-SEC-020, T-SEC-021 |
| NF-SEC-10 | Plain errors and neutral app switcher | T-SEC-022, T-SEC-023 |
| NF-SEC-11 | No unused permissions | T-SEC-024 |
| NF-SEC-12 | Open lists are covered in the app switcher | T-SEC-025 |
| NF-SEC-13 | Android recents screenshot is off | T-SEC-026, T-SEC-027 |
| F-UI-01 | Empty state | T-UI-001 |
| F-UI-02 | Validation messages | T-UI-002, T-UI-003 |
| F-UI-07 | All validation messages at once | T-UI-008, T-UI-009 |
| F-UI-08 | Home screen title | T-UI-010 |
| F-UI-09 | Empty state is centred | T-UI-011 |
| F-UI-14 | Sheets and the photo viewer clear the bottom inset (added at the start of Part 4) | T-UI-029, T-UI-030, T-UI-031 |
| NF-UI-03 | Touch targets and labels | T-UI-004 |
| NF-UI-04 | Theme in one file | T-UI-005, T-UI-014 |
| NF-UI-05 | Two-tab shell | T-UI-006 |
| NF-UI-06 | Large text | T-UI-007 |
| NF-ARC-01 | Module borders | T-ARC-001, T-ARC-002 |
| NF-ARC-02 | One contract, two implementations | T-ARC-003, T-ARC-004 |
| NF-CI-01 | Workflow safety | T-CI-001 |
| NF-CI-02 | Traceability check | T-CI-002 |
| NF-CI-03 | APK permission check | T-CI-003 |
| NF-CI-04 | Dependabot | T-CI-004 |
| NF-CI-05 | Native module versions match Expo | T-CI-005, T-CI-006 |
| NF-CI-06 | APK permission allow list | T-CI-007 |
| NF-CI-07 | APK manifest flags and exported components | T-CI-008, T-CI-009 |
| NF-CI-08 | Build job keeps the Gradle result and its log | T-CI-010 |
| NF-CI-09 | mobsfscan covers the generated Android project | T-CI-011 |
| NF-CI-10 | The Maestro flow matches the screens | T-CI-012, T-CI-021 |
| NF-CI-11 | The device check runs on pull requests | T-CI-013, T-CI-015, T-CI-019, T-CI-020, T-CI-022..024 |

### 15.2 Part 2 (planned scenarios and tests are in `.kiro/specs/part-2-photos/requirements.md`)

| Area | IDs |
|---|---|
| PHOTO | F-PHOTO-01 to F-PHOTO-16 (photos on the form, limit, camera, library, gallery save, removal, image processing, deleting and missing files, safe save, retention, clean-up, pending result, store and repository contracts, viewer and list) |
| DB | F-DB-13 to F-DB-15 (migration 2, failed migration, photo table rules) |
| SEC | NF-SEC-14 to NF-SEC-20 (no metadata, temporary files, permissions, write-only gallery port, media library lint rule, file names, viewer cover) |
| DATA, ARC, CI | F-DATA-03, NF-ARC-03, NF-CI-14 |

### 15.3 Part 3 (planned scenarios and tests are in `.kiro/specs/part-3-trends/requirements.md`)

| Area | IDs |
|---|---|
| TREND | F-TREND-01 to F-TREND-08 (tab, ranges, figures, week bars, most used buildings, service, reader, screen states) |
| SCORE | F-SCORE-01 to F-SCORE-05 (scoring function, dots, order, trend, worked examples) |
| EXP | F-EXP-01 to F-EXP-10 (60-day expiry, most recent kept, one transaction oldest first, same answer, corrections, 180-day memory, photo files, clean-up on open, list line) |
| CHIP | F-CHIP-01 to F-CHIP-02 (up to 3 chips, tap fills zone and level only) |
| DB | F-DB-16 to F-DB-19 (migration 3, upgrade from 2, constraints, row checks) |
| DATA | F-DATA-04 (delete all removes memory) |
| SEC | NF-SEC-21 to NF-SEC-24 (read-only reader, deleted text gone, no logging, no new permission or package) |
| ARC | NF-ARC-04 to NF-ARC-05 (trends borders, one contract two implementations) |
| UI, CI | NF-UI-11, NF-UI-12, NF-UI-13, NF-CI-15 |
| FIX | F-FIX-01 and F-FIX-02 (camera-open mark on throw, one photo folder name) |

### 15.4 Part 4 (planned scenarios and tests are in `.kiro/specs/part-4-store/requirements.md`)

| F-ID | Title | Tests |
|---|---|---|
| F-STORE-01 | Back and unsaved changes | T-STORE-001, T-STORE-002, T-STORE-003 |
| F-STORE-02 | Edge to edge | T-STORE-004, T-STORE-005 |
| F-STORE-03 | Tablets, landscape and split screen | T-STORE-006, T-STORE-007, T-STORE-008 |
| F-STORE-04 | Version name and number | T-STORE-009, T-STORE-010, T-STORE-011 |
| F-STORE-05 | Target API 36 and release shrinking | T-STORE-012 |
| F-STORE-06 | The package check | T-STORE-013 to T-STORE-017, T-STORE-046 |
| F-STORE-07 | iOS configuration | T-STORE-018, T-STORE-019, T-STORE-020 |
| F-STORE-08 | The store-check workflow | T-STORE-021, T-STORE-022, T-STORE-023 |
| F-STORE-09 | The store-release workflow | T-STORE-024 to T-STORE-027, T-STORE-043, T-STORE-044 |
| F-STORE-10 | Listing text within limits | T-STORE-028, T-STORE-029 |
| F-STORE-11 | Data safety and App Privacy answers | T-STORE-030, T-STORE-031 |
| F-STORE-12 | The privacy policy page | T-STORE-032, T-STORE-033 |
| F-STORE-13 | The policy link in the app | T-STORE-034, T-STORE-035 |
| F-STORE-14 | Icons and screenshots | T-STORE-036, T-STORE-037, T-STORE-045 |
| F-STORE-15 | Owner checklist and release runbook | T-STORE-038, T-STORE-039 |
| NF-STORE-16 | No new permission, package or network use | T-STORE-040, T-STORE-041 |
| NF-STORE-17 | Earlier CI stays as it was | T-STORE-042 |
| F-UI-14 | Sheets and the photo viewer clear the bottom inset (Part 1 file) | T-UI-029, T-UI-030, T-UI-031 |

### 15.5 Part 5 (scenarios and tests are in `.kiro/specs/part-5-quality/requirements.md`)

| F-ID | Title | Tests |
|---|---|---|
| NF-CI-16 | The lifecycle is complete and true | T-CI-031, T-CI-032 |
| NF-CI-17 | Every package has an allowed licence | T-CI-033 |
| NF-CI-18 | Coverage has a lower limit | T-CI-034 |

### 15.6 Part 6 (scenarios and tests are in `.kiro/specs/part-6-journeys/requirements.md`)

| F-ID | Title | Tests |
|---|---|---|
| F-JNY-01 | My first parking | T-JNY-001 |
| F-JNY-02 | A usual level | T-JNY-002 |
| F-JNY-03 | Zones | T-JNY-003 |
| F-JNY-04 | Yesterday | T-JNY-004 |
| F-JNY-05 | Discard | T-JNY-005 |
| F-JNY-06 | Missing details | T-JNY-006 |
| F-JNY-07 | Buildings | T-JNY-007 |
| F-JNY-08 | A photo | T-JNY-008 |
| NF-DEV-01 | Restart | T-DEV-001 |
| NF-DEV-02 | Camera refused | T-DEV-002 |
| NF-DEV-03 | Hostile text | T-DEV-003 |
| NF-DEV-04 | Small screen | T-DEV-004 |
| NF-DEV-05 | Landscape | T-DEV-005 |
| NF-DEV-06 | Old data | T-DEV-006 |
| NF-DEV-07 | Many records | T-DEV-007 |
| NF-DEV-08 | Backup and restore | T-DEV-008 |
| NF-CI-19 | The flows fit the screens | T-CI-035, T-CI-036, T-CI-037 |
| NF-CI-20 | The journeys run on an emulator | T-CI-038, T-CI-039, T-CI-040 |

## 16. Known limitations

- A record is not proof of anything. The app cannot tell whether a spot is legal.
- No location, map or reminder. The user types the lot number.
- Data lives on one phone. It moves only through the phone's own backup or transfer. If the OS skips a backup, data is lost with the phone.
- iOS is bundled in CI but is not released or tested on a device.
- No database encryption of the app's own (see "Not added" in section 6.2). The phone's own storage encryption applies.
- The neutral cover in the app switcher is best effort and depends on the OS snapshot timing.
- Records older than 60 days are deleted when the app opens, except the most recent parking. The strength scores of deleted records stay as memory for up to 180 days after the last visit to the building, then they are deleted (section 5.3).
- A card on the Trends tab is only as good as the visits the user saved. A building not visited for 180 days loses its memory even if its most recent parking is kept.
- Building and zone names use SQLite NOCASE, which folds ASCII case only. Names that differ only by a non-ASCII capital (for example "É" and "é") count as different (D-16).
- Release APKs signed with Expo's public debug key before Part 4 are for testing only. From Part 4 only `store-release` signs with the upload key, and it has not run: the owner must create the secrets (STORE-CHECKLIST.md).
- Part 4 facts about the store rules that could not be read on the official page are marked unverified in D-45 and are checked again by the owner before the first upload.
- Sandbox checks cannot run an emulator, Gradle or Docker. Those checks run in CI.
