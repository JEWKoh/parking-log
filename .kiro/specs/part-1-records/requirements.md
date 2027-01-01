# Part 1 requirements: records

Source of truth for contracts, limits and constants is SPEC.md. This file only lists requirements, their scenarios and their planned tests. Nothing here redefines a value.

## ID format (read by scripts/check-traceability.mjs)

- A requirement starts with a line `### F-<AREA>-<nn>: <title>   (Part 1)` or `### NF-<AREA>-<nn>: <title>   (Part 1)`. AREA is 2 to 5 capital letters.
- Each requirement block holds exactly one line `Scenarios: <SC-ids, comma separated>` and one line `Tests: <T-ids, comma separated>`.
- Scenario ID: `SC-<AREA>-<nn><letter>`, for example `SC-ZONE-05b`. Its Gherkin scenario in `.kiro/specs/part-1-records/features/<area>.feature` carries the tags `@F-<AREA>-<nn>` (or `@NF-...`) and `@SC-<AREA>-<nn><letter>`.
- Test ID: `T-<AREA>-<nnn>`. The test name starts with the ID, for example `it("T-ZONE-007: ...")`. Each T-ID covers exactly one requirement and one scenario. The table in design.md maps them.
- Every requirement has at least one scenario and one test. Numbers are never reused.
- Error codes (E_VALIDATION, E_DUPLICATE, E_IN_USE, E_NOT_FOUND, E_DB_DAMAGED) are defined once in SPEC.md.

Areas: BLD (Buildings), ZONE (Zones), HOME (Home), LEVEL (Levels), PARK (Parkings), DATE (Date), DATA (Delete all data), DB (Database), SEC (Security), UI (Screens), ARC (Architecture), CI (Continuous integration).


## Buildings

### F-BLD-01: Add a saved building   (Part 1)

- R1. WHEN the user adds a building with a valid name THE system SHALL save it with a new UUID and the name trimmed with repeated spaces reduced to one.
- R2. IF the name is empty after trimming or longer than 80 characters THEN THE system SHALL refuse it, returning E_VALIDATION.
- R3. WHILE no building has been added THE system SHALL hold no buildings and no zones.

Scenarios: SC-BLD-01a, SC-BLD-01b, SC-BLD-01c, SC-BLD-01d
Tests: T-BLD-001, T-BLD-002, T-BLD-003, T-BLD-004

### F-BLD-02: Building names are unique   (Part 1)

- R1. IF a building name equals a saved name ignoring case and extra spaces THEN THE system SHALL refuse it, returning E_DUPLICATE.
- R2. THE database SHALL also refuse two building names that differ only by case.

Scenarios: SC-BLD-02a, SC-BLD-02b, SC-BLD-02c
Tests: T-BLD-005, T-BLD-006, T-BLD-007

### F-BLD-03: Rename a building   (Part 1)

- R1. WHEN the user renames a building THE system SHALL change the stored name once and every past record SHALL show the new name.
- R2. IF the new name is invalid or already used THEN THE system SHALL refuse it with E_VALIDATION or E_DUPLICATE and keep the old name.

Scenarios: SC-BLD-03a, SC-BLD-03b
Tests: T-BLD-008, T-BLD-009

### F-BLD-04: Delete a building   (Part 1)

- R1. WHEN the user deletes a building that no parking uses THE system SHALL remove the building and its zones.
- R2. IF any parking uses the building THEN THE system SHALL refuse the delete, returning E_IN_USE, and the screen SHALL explain why.

Scenarios: SC-BLD-04a, SC-BLD-04b, SC-BLD-04c
Tests: T-BLD-010, T-BLD-011, T-BLD-012

### F-BLD-05: Building dropdown order and filter   (Part 1)

- R1. THE building list SHALL show Home first, then the other buildings most recently used first, then never-used buildings newest first.
- R2. WHEN the user types in the filter box THE list SHALL show buildings whose name contains the text, ignoring case.
- R3. WHEN no saved building has exactly the typed name THE list SHALL offer "Add <name>", which saves a new building and selects it.

Scenarios: SC-BLD-05a, SC-BLD-05b, SC-BLD-05c, SC-BLD-05d
Tests: T-BLD-013, T-BLD-014, T-BLD-015, T-BLD-016

### F-BLD-06: Building list loading and error   (Part 1, added in the Part 3 design check)

- R1. WHILE the building list is loading THE sheet SHALL show plain placeholder rows without motion and SHALL NOT show "Type a name to add your first building." or the "Set home" row.
- R2. IF the building list cannot be read THEN THE sheet SHALL show "Could not load your buildings." with an alert role and a "Try again" button, with no technical text, and "Try again" SHALL read the list again.

Scenarios: SC-BLD-06a, SC-BLD-06b
Tests: T-BLD-017, T-BLD-018


## Zones

### F-ZONE-01: Add a zone   (Part 1)

- R1. WHEN the user adds a zone to a building THE system SHALL save it with a new UUID and a name of 1 to 30 characters, trimmed with repeated spaces reduced to one.
- R2. WHEN the first zone is added to a building THE system SHALL leave every older record of that building without a zone.
- R3. IF the zone name is empty or longer than 30 characters THEN THE system SHALL refuse it, returning E_VALIDATION.

Scenarios: SC-ZONE-01a, SC-ZONE-01b, SC-ZONE-01c
Tests: T-ZONE-001, T-ZONE-002, T-ZONE-003

### F-ZONE-02: Zone names are unique inside one building   (Part 1)

- R1. IF a zone name equals another zone of the same building ignoring case and extra spaces THEN THE system SHALL refuse it, returning E_DUPLICATE.
- R2. WHEN two different buildings use the same zone name THE system SHALL accept both.

Scenarios: SC-ZONE-02a, SC-ZONE-02b, SC-ZONE-02c
Tests: T-ZONE-004, T-ZONE-005, T-ZONE-006

### F-ZONE-03: Rename a zone   (Part 1)

- R1. WHEN the user renames a zone THE system SHALL change the stored name once and every past record SHALL show the new zone name.
- R2. IF the new name is invalid or duplicated THEN THE system SHALL keep the old name and return E_VALIDATION or E_DUPLICATE.

Scenarios: SC-ZONE-03a, SC-ZONE-03b
Tests: T-ZONE-007, T-ZONE-008

### F-ZONE-04: Delete a zone   (Part 1)

- R1. WHEN the user deletes a zone that no parking uses THE system SHALL remove it.
- R2. IF any parking uses the zone THEN THE system SHALL refuse the delete, returning E_IN_USE, and the screen SHALL explain why.
- R3. WHEN the user presses delete on a zone THE screen SHALL ask for confirmation, and cancelling SHALL keep the zone.

Scenarios: SC-ZONE-04a, SC-ZONE-04b, SC-ZONE-04c, SC-ZONE-04d
Tests: T-ZONE-009, T-ZONE-010, T-ZONE-011, T-ZONE-019

### F-ZONE-05: Zone is required only for buildings with zones   (Part 1)

- R1. WHILE the chosen building has at least one zone THE system SHALL require a zone to save a parking, returning E_VALIDATION when it is missing.
- R2. WHILE the chosen building has no zones THE system SHALL save the parking with no zone.
- R3. IF the zone belongs to another building THEN THE system SHALL refuse the parking, returning E_VALIDATION, and the database SHALL refuse it too.

Scenarios: SC-ZONE-05a, SC-ZONE-05b, SC-ZONE-05c, SC-ZONE-05d
Tests: T-ZONE-012, T-ZONE-013, T-ZONE-014, T-ZONE-015

### F-ZONE-06: Zone controls on the form   (Part 1)

- R1. WHILE the chosen building has zones THE form SHALL show a Zone dropdown whose last row is "Add zone".
- R2. WHILE the chosen building has no zones THE form SHALL show a small "Add zone" action instead of the dropdown.
- R3. THE form SHALL offer rename and delete on each zone.

Scenarios: SC-ZONE-06a, SC-ZONE-06b, SC-ZONE-06c
Tests: T-ZONE-016, T-ZONE-017, T-ZONE-018


## Home

### F-HOME-01: Only one Home building   (Part 1)

- R1. WHEN the user sets a building as Home THE system SHALL clear the old Home and set the new one in one transaction.
- R2. THE database SHALL refuse two Home buildings.
- R3. WHEN Home changes THE old Home building SHALL stay saved.

- R4. WHEN the user adds a new building as Home THE system SHALL save it and clear the old Home in one transaction, so a failure leaves no new building.

Scenarios: SC-HOME-01a, SC-HOME-01b, SC-HOME-01c, SC-HOME-01d
Tests: T-HOME-001, T-HOME-002, T-HOME-003, T-HOME-008

### F-HOME-02: Remove Home   (Part 1)

- R1. WHEN the user removes Home from a building THE system SHALL keep the building saved with no Home mark.

Scenarios: SC-HOME-02a
Tests: T-HOME-004

### F-HOME-03: Home row in the building list   (Part 1)

- R1. WHILE a Home building exists THE building list SHALL show it at the top with a home icon.
- R2. WHILE no Home building exists THE top row SHALL read "Set home" and let the user pick or add a building.
- R3. WHEN the user taps the Home row THE form SHALL select that building and SHALL NOT fill zone, level or lot number.

Scenarios: SC-HOME-03a, SC-HOME-03b, SC-HOME-03c
Tests: T-HOME-005, T-HOME-006, T-HOME-007


## Levels

### F-LEVEL-01: Level options   (Part 1)

- R1. THE level dropdown SHALL list, in order: levels used before at the chosen building (most recent first, at most 5, no repeats), "Open air", B1, B2, B2M, B3, B4, B5, levels 1 to 21, then "Other".

Scenarios: SC-LEVEL-01a, SC-LEVEL-01b, SC-LEVEL-01c
Tests: T-LEVEL-001, T-LEVEL-002, T-LEVEL-003

### F-LEVEL-02: Open air level   (Part 1)

- R1. WHEN the user picks "Open air" THE system SHALL save the code OPEN_AIR and show it as "Open air".

Scenarios: SC-LEVEL-02a
Tests: T-LEVEL-004

### F-LEVEL-03: Split levels A and B   (Part 1)

- R1. WHILE a level from 1 to 21 is chosen THE form SHALL offer none, A or B beside the dropdown and SHALL save one value such as "3A".
- R2. THE form SHALL NOT offer the choice for basement levels, Open air or Other.

Scenarios: SC-LEVEL-03a, SC-LEVEL-03b
Tests: T-LEVEL-005, T-LEVEL-006

### F-LEVEL-04: Other level   (Part 1)

- R1. WHEN the user picks "Other" THE form SHALL ask for the level as printed on the sign, 1 to 20 characters after trimming.
- R2. IF the text is empty or longer than 20 characters THEN THE system SHALL refuse it, returning E_VALIDATION.

Scenarios: SC-LEVEL-04a, SC-LEVEL-04b
Tests: T-LEVEL-007, T-LEVEL-008

### F-LEVEL-05: Level is required   (Part 1)

- R1. IF no level is chosen THEN THE system SHALL refuse the parking, returning E_VALIDATION.

Scenarios: SC-LEVEL-05a
Tests: T-LEVEL-009

### F-LEVEL-06: Group headings in the level list   (Part 1)

- R1. THE level list SHALL show a small heading above each group of options: "Used here" for the levels used before at the building, "Open air", "Basement", "Levels" for 1 to 21, and "Other".
- R2. WHEN no level was used before at the building THE list SHALL NOT show the "Used here" heading.

Scenarios: SC-LEVEL-06a, SC-LEVEL-06b
Tests: T-LEVEL-010, T-LEVEL-011

### F-LEVEL-07: Typed levels are saved in capitals   (Part 1)

- R1. WHEN a parking is saved THE system SHALL save the level in capitals with every run of spaces reduced to one space, so "3a" and "3A" are the same level.
- R2. THE system SHALL apply the length limit to the level after this change.

Scenarios: SC-LEVEL-07a, SC-LEVEL-07b
Tests: T-LEVEL-012, T-LEVEL-013

### F-LEVEL-08: The A and B choice stays on one line   (Part 1)

- R1. WHILE the text size is normal and the screen is 390 dp wide THE none, A and B choice SHALL stay on one line.

Scenarios: SC-LEVEL-08a
Tests: T-LEVEL-014


## Parkings

### F-PARK-01: Create a parking   (Part 1)

- R1. WHEN the user saves a valid form THE system SHALL store one parking with exactly building, zone (when the building has zones), level, lot number and date, a new UUID and a created time.

Scenarios: SC-PARK-01a, SC-PARK-01b
Tests: T-PARK-001, T-PARK-002

### F-PARK-02: Edit a parking   (Part 1)

- R1. WHEN the user changes a saved parking and saves THE system SHALL keep its id and store the new values.
- R2. IF the parking no longer exists THEN THE system SHALL return E_NOT_FOUND.

Scenarios: SC-PARK-02a, SC-PARK-02b
Tests: T-PARK-003, T-PARK-004

### F-PARK-03: Delete a parking   (Part 1)

- R1. WHEN the user confirms Delete on a saved parking THE system SHALL remove it.
- R2. IF the user cancels the confirmation THEN THE system SHALL keep the parking.

Scenarios: SC-PARK-03a, SC-PARK-03b
Tests: T-PARK-005, T-PARK-006

### F-PARK-04: Building is required   (Part 1)

- R1. IF no building is chosen THEN THE system SHALL refuse the parking, returning E_VALIDATION.
- R2. IF the building does not exist THEN THE system SHALL refuse it, returning E_NOT_FOUND, and the database SHALL refuse it too.

Scenarios: SC-PARK-04a, SC-PARK-04b, SC-PARK-04c
Tests: T-PARK-007, T-PARK-008, T-PARK-009

### F-PARK-05: Lot number   (Part 1)

- R1. THE lot number SHALL be text of 1 to 20 characters after trimming, so "A-12" and "007" are kept as typed.
- R2. IF the lot number is empty or longer than 20 characters THEN THE system SHALL refuse it, returning E_VALIDATION.

Scenarios: SC-PARK-05a, SC-PARK-05b, SC-PARK-05c
Tests: T-PARK-010, T-PARK-011, T-PARK-012

### F-PARK-06: Changing the building clears the rest   (Part 1)

- R1. WHEN the user chooses a different building THE form SHALL clear zone, level and lot number.

Scenarios: SC-PARK-06a, SC-PARK-06b
Tests: T-PARK-013, T-PARK-014

### F-PARK-07: Parking list   (Part 1)

- R1. THE list SHALL group parkings by month, newest first, and within a day newest added first.
- R2. EACH row SHALL show the building name, then zone, level and lot (for example "Green Zone, B2, Lot 145"; numbered levels follow F-PARK-12), and the date (for example "Thu 31 Dec 2026").
- R3. WHEN the user taps a row THE app SHALL open it for editing.

Scenarios: SC-PARK-07a, SC-PARK-07b, SC-PARK-07c
Tests: T-PARK-015, T-PARK-016, T-PARK-017

### F-PARK-08: Save once   (Part 1)

- R1. WHEN the user taps Save twice quickly THE system SHALL save one parking.

Scenarios: SC-PARK-08a
Tests: T-PARK-018

### F-PARK-09: Unsaved changes   (Part 1)

- R1. WHEN the user leaves the form with unsaved changes THE app SHALL ask for confirmation.
- R2. WHEN the user leaves a form with no changes THE app SHALL NOT ask.

Scenarios: SC-PARK-09a, SC-PARK-09b
Tests: T-PARK-019, T-PARK-020

### F-PARK-10: Check order   (Part 1)

- R1. WHEN a parking is saved THE system SHALL check the shape and length of every field before the building, zone and date rules, so the first message names the field with the shape problem.

Scenarios: SC-PARK-10a
Tests: T-PARK-021

### F-PARK-11: Save reports every problem   (Part 1)

- R1. IF more than one field is invalid THEN THE system SHALL refuse the parking, returning E_VALIDATION, and SHALL list every problem with its field.
- R2. THE first problem in the list SHALL be the one that F-PARK-10 puts first.

Scenarios: SC-PARK-11a
Tests: T-PARK-022

### F-PARK-12: Numbered levels read "Level 3A" in the list   (Part 1)

- R1. WHEN a row shows a level from 1 to 21, with or without A or B, THE list SHALL write it as "Level 3A" (for example "Level 3A, Lot 12") and the spoken label SHALL use the same words.
- R2. THE list SHALL NOT change the wording of basement levels, Open air and typed levels.

Scenarios: SC-PARK-12a, SC-PARK-12b
Tests: T-PARK-023, T-PARK-024


## Date

### F-DATE-01: Date defaults to today   (Part 1)

- R1. THE date SHALL default to today's calendar date on the phone, taken from the injected clock and never derived from UTC.

Scenarios: SC-DATE-01a, SC-DATE-01b
Tests: T-DATE-001, T-DATE-002

### F-DATE-02: No future date   (Part 1)

- R1. IF the date is after today THEN THE system SHALL refuse the parking, returning E_VALIDATION.

Scenarios: SC-DATE-02a
Tests: T-DATE-003

### F-DATE-03: Date window of 60 days   (Part 1)

- R1. IF the date is more than 60 days before today THEN THE system SHALL refuse a new or changed date, returning E_VALIDATION.
- R2. WHEN the user edits a parking and leaves its date unchanged THE system SHALL accept the date.

Scenarios: SC-DATE-03a, SC-DATE-03b
Tests: T-DATE-004, T-DATE-005

### F-DATE-04: Day buttons   (Part 1)

- R1. THE date row SHALL have previous-day and next-day buttons around the date.
- R2. WHILE the date is today THE next-day button SHALL be disabled.
- R3. WHEN the date moves across 31 December and 1 January THE date SHALL stay correct in both directions.

Scenarios: SC-DATE-04a, SC-DATE-04b, SC-DATE-04c
Tests: T-DATE-006, T-DATE-007, T-DATE-008


## Delete all data

### F-DATA-01: Delete all my data   (Part 1)

- R1. WHEN the user confirms "Delete all my data" THE system SHALL remove every parking, building, zone and Home mark in one transaction and overwrite the content.
- R2. THE confirmation SHALL say that an older copy in the phone's own backup is replaced by the phone's next backup.
- R3. IF the user cancels THEN THE system SHALL change nothing.
- R4. IF the deletion fails THEN THE system SHALL keep all data and show a plain message.

- R5. IF the log file cannot be truncated after the deletion THEN THE system SHALL try again a few times and, when it still fails, report that the data was deleted but the clean-up must be repeated, instead of reporting success.

Scenarios: SC-DATA-01a, SC-DATA-01b, SC-DATA-01c, SC-DATA-01d, SC-DATA-01e, SC-DATA-01f
Tests: T-DATA-001, T-DATA-002, T-DATA-003, T-DATA-004, T-DATA-005, T-DATA-006

### F-DATA-02: Delete all my data removes the damaged copy   (Part 1)

- R1. WHEN the user confirms "Delete all my data" THE system SHALL also remove the damaged-database copy (parking-log-damaged-copy.db) and its -wal and -shm files, each only if it exists.
- R2. IF a copy file cannot be removed THEN THE system SHALL report that the data was deleted but the copy was not removed, instead of reporting success.
- R3. IF no copy exists THEN THE system SHALL report success.

Scenarios: SC-DATA-02a, SC-DATA-02b, SC-DATA-02c
Tests: T-DATA-007, T-DATA-008, T-DATA-009


## Database

### F-DB-01: Migration 1 on a new database   (Part 1)

- R1. WHEN the app opens a new database THE system SHALL run migration 1 in one transaction and set user_version to 1.
- R2. WHEN the app opens an up-to-date database THE system SHALL run no migration.

Scenarios: SC-DB-01a, SC-DB-01b
Tests: T-DB-001, T-DB-002

### F-DB-02: Failed migration keeps old data   (Part 1)

- R1. IF a migration fails THEN THE system SHALL roll it back, leave user_version and old data unchanged and report a plain message.

Scenarios: SC-DB-02a
Tests: T-DB-003

### F-DB-03: Connection settings   (Part 1)

- R1. EVERY connection SHALL set foreign_keys ON and trusted_schema OFF.
- R2. THE write connection SHALL also set secure_delete ON and run wal_checkpoint(TRUNCATE) after each clean-up.

Scenarios: SC-DB-03a, SC-DB-03b
Tests: T-DB-004, T-DB-005

### F-DB-04: Read connection cannot write   (Part 1)

- R1. THE read connection SHALL have query_only ON and refuse every write.

Scenarios: SC-DB-04a
Tests: T-DB-006

### F-DB-05: Database enforces the rules   (Part 1)

- R1. EVERY table SHALL be STRICT.
- R2. THE database SHALL refuse names, levels and lot numbers outside their length or trim rules and dates not shaped YYYY-MM-DD.

Scenarios: SC-DB-05a, SC-DB-05b
Tests: T-DB-007, T-DB-008

### F-DB-06: Damaged database file   (Part 1)

- R1. WHEN PRAGMA quick_check on open reports a problem THE system SHALL keep a copy of the file, say so plainly, and SHALL NOT delete or replace it silently.

- R2. IF the file fails to open for a reason other than quick_check THEN THE system SHALL report that error, SHALL NOT call the file damaged and SHALL NOT copy it.
- R3. IF the copy of a damaged file cannot be made THEN THE message SHALL say that no copy was kept and that nothing was deleted.

Scenarios: SC-DB-06a, SC-DB-06b, SC-DB-06c
Tests: T-DB-009, T-DB-012, T-DB-013

### F-DB-07: Multi-row changes are transactions   (Part 1)

- R1. EVERY change that touches more than one row SHALL run in one transaction.

Scenarios: SC-DB-07a
Tests: T-DB-010

### F-DB-08: Rows are checked before use   (Part 1)

- R1. THE system SHALL check every row read from the database against a strict type before using it.

Scenarios: SC-DB-08a
Tests: T-DB-011

### F-DB-09: A failed open closes what it opened   (Part 1)

- R1. IF opening the read connection or setting the write connection fails THEN THE system SHALL close the write connection before reporting the error.

Scenarios: SC-DB-09a, SC-DB-09b
Tests: T-DB-014, T-DB-015

### F-DB-10: An existing damaged copy is kept   (Part 1)

- R1. WHEN a database is found damaged and a damaged copy already exists THE system SHALL NOT overwrite or remove that copy and SHALL still report E_DB_DAMAGED.
- R2. IF making the copy fails part way THEN THE system SHALL remove what was written, so that a later launch tries to make the copy again.
- R3. THE check for an existing copy SHALL say no for a file with no schema, yes for a file with tables and yes for a file that cannot be read.

Scenarios: SC-DB-10a, SC-DB-10b, SC-DB-10c
Tests: T-DB-016, T-DB-028, T-DB-029

### F-DB-11: Start again after a damaged database   (Part 1)

- R1. WHEN the open fails with E_DB_DAMAGED THE screen SHALL offer "Start again" and SHALL NOT offer "Try again".
- R2. WHEN the user taps "Start again" THE system SHALL ask for confirmation, saying plainly that the saved parkings on this phone will be removed and cannot be recovered.
- R3. IF the user cancels THEN THE system SHALL change nothing.
- R4. WHEN the user confirms THE system SHALL remove the damaged database and the damaged copy, create a new empty database and open the app.
- R5. IF a file cannot be removed THEN THE system SHALL say so plainly and offer "Try again".
- R6. IF the database file was removed but the damaged copy cannot be removed THEN THE system SHALL say so plainly and offer "Start again" again, not "Try again", so that the app never opens with the copy still on disk and no message.
- R7. WHEN the database file is already missing THE system SHALL still remove its -journal, -wal and -shm files, and the same for the damaged copy.
- R8. IF removing a file fails for a reason other than "not found" (for example the file is in use) THEN THE system SHALL report the failure and not treat it as removed.

Scenarios: SC-DB-11a, SC-DB-11b, SC-DB-11c, SC-DB-11d, SC-DB-11e, SC-DB-11f, SC-DB-11g
Tests: T-DB-017, T-DB-018, T-DB-019, T-DB-020, T-DB-024, T-DB-025, T-DB-026, T-DB-027

### F-DB-12: Try again after any other open failure   (Part 1)

- R1. WHEN the open fails for any reason other than E_DB_DAMAGED THE screen SHALL offer "Try again" and SHALL NOT offer "Start again".
- R2. WHEN the user taps "Try again" THE system SHALL open the database again and SHALL NOT delete or change any file.

Scenarios: SC-DB-12a, SC-DB-12b, SC-DB-12c
Tests: T-DB-021, T-DB-022, T-DB-023


## Security

### NF-SEC-01: Text is data, not SQL   (Part 1)

- R1. WHEN a lot number or name contains SQL text THE system SHALL store and return it unchanged.

Scenarios: SC-SEC-01a
Tests: T-SEC-001

### NF-SEC-02: Deleted text is gone from the files   (Part 1)

- R1. WHEN a record, building or all data is deleted THE deleted text SHALL NOT remain in the database file or its -wal file.

Scenarios: SC-SEC-02a, SC-SEC-02b, SC-SEC-02c
Tests: T-SEC-002, T-SEC-003, T-SEC-004

### NF-SEC-03: Logs hold no parking details   (Part 1)

- R1. THE app SHALL NOT write building names, zones, levels, lot numbers, photo names or file paths to any log, and release builds SHALL have no console output.

Scenarios: SC-SEC-03a, SC-SEC-03b
Tests: T-SEC-005, T-SEC-006

### NF-SEC-04: Links and route parameters are untrusted   (Part 1)

- R1. WHEN a link opens the app THE app SHALL open a tab at most and SHALL NOT add, change or delete data or fill a form.
- R2. THE system SHALL check route parameters and show a plain not-found screen for an invalid one.

Scenarios: SC-SEC-04a, SC-SEC-04b
Tests: T-SEC-007, T-SEC-008

### NF-SEC-05: Lint rules fail on bad examples   (Part 1)

- R1. THE lint configuration SHALL reject fetch, XMLHttpRequest and WebSocket in src.
- R2. THE lint configuration SHALL reject expo-sqlite outside src/shared/db.
- R3. THE lint configuration SHALL reject built SQL text, template values and raw exec outside migrations.
- R4. THE lint configuration SHALL reject expo-media-library anywhere in Part 1.

Scenarios: SC-SEC-05a, SC-SEC-05b, SC-SEC-05c, SC-SEC-05d
Tests: T-SEC-009, T-SEC-010, T-SEC-011, T-SEC-012

### NF-SEC-06: Permissions   (Part 1)

- R1. THE Android config SHALL allow no permission in Part 1 (camera arrives in Part 2) and block every permission listed in SPEC.md, each with the android.permission. prefix.
- R2. THE config SHALL also block INTERNET whenever the build is not a local development build.

Scenarios: SC-SEC-06a, SC-SEC-06b
Tests: T-SEC-013, T-SEC-014

### NF-SEC-07: Backup rules   (Part 1)

- R1. THE Android config SHALL set allowBackup true and write dataExtractionRules with disableIfNoEncryptionCapabilities on cloud-backup that include only files/SQLite and with device-transfer that include files/SQLite and files/photos (added in Part 2), and fullBackupContent with requireFlags clientSideEncryption that include only files/SQLite.
- R2. THE iOS config SHALL keep database files in the document folder and SHALL NOT turn on file sharing.

Scenarios: SC-SEC-07a, SC-SEC-07b, SC-SEC-07c
Tests: T-SEC-015, T-SEC-016, T-SEC-017

### NF-SEC-08: Manifest hardening   (Part 1)

- R1. THE Android config SHALL export only the launcher activity, keep cleartext traffic off and the app not debuggable in release, and enable code shrinking.
- R2. THE iOS config SHALL set data protection to Complete and supportsTablet false.

Scenarios: SC-SEC-08a, SC-SEC-08b
Tests: T-SEC-018, T-SEC-019

### NF-SEC-09: Dependencies   (Part 1)

- R1. THE project SHALL pin exact versions, commit the lockfile and contain no analytics, advertising or crash-reporting package.
- R2. EVERY version in `overrides` SHALL be exact, at any depth, and package-lock.json SHALL use it. An override whose package is gone SHALL fail the check, so that it is removed.

Scenarios: SC-SEC-09a, SC-SEC-09b
Tests: T-SEC-020, T-SEC-021

### NF-SEC-10: Plain errors and neutral app switcher   (Part 1)

- R1. THE app SHALL show plain error messages with no technical detail, SQL, file path or stack.
- R2. WHEN the app is not active THE app SHALL cover its content with a neutral screen.

Scenarios: SC-SEC-10a, SC-SEC-10b
Tests: T-SEC-022, T-SEC-023

### NF-SEC-11: No unused permissions   (Part 1)

- R1. THE Android config SHALL block VIBRATE and WRITE_EXTERNAL_STORAGE, which the Expo template adds by default and Part 1 does not use, so the generated manifest marks both with tools:node="remove".
- R2. THE VIBRATE and WRITE_EXTERNAL_STORAGE blocks SHALL apply to release and development builds.

Scenarios: SC-SEC-11a
Tests: T-SEC-024

### NF-SEC-12: Open lists are covered in the app switcher   (Part 1)

- R1. WHILE the app is not active THE app SHALL cover the building, zone and level lists with the neutral screen, because each list opens in its own window above the app cover.
- R2. WHEN the app becomes active again THE app SHALL remove the cover from the open list.

Scenarios: SC-SEC-12a
Tests: T-SEC-025

### NF-SEC-13: Android recents screenshot is off   (Part 1)

- R1. THE Android config SHALL add a call to setRecentsScreenshotEnabled(false) to MainActivity.onCreate, guarded by SDK_INT >= TIRAMISU (Android 13), and add it only once when the plugin runs again.
- R2. THE Android config SHALL NOT use FLAG_SECURE, so the user's own screenshots still work.
- R3. THE Android config SHALL set an empty android:taskAffinity on the launcher activity.

Scenarios: SC-SEC-13a, SC-SEC-13b
Tests: T-SEC-026, T-SEC-027


## Screens

### F-UI-01: Empty state   (Part 1)

- R1. WHILE no parking is saved THE home screen SHALL show one short sentence and the "Add parking" button.

Scenarios: SC-UI-01a
Tests: T-UI-001

### F-UI-02: Validation messages   (Part 1)

- R1. WHEN a field is invalid THE form SHALL show a message next to that field and announce it to screen readers.
- R2. WHEN the lot number is empty THE message SHALL read "Enter the lot number".

Scenarios: SC-UI-02a, SC-UI-02b
Tests: T-UI-002, T-UI-003

### F-UI-07: All validation messages at once   (Part 1)

- R1. WHEN the user saves a form with several invalid fields THE form SHALL show every message at once, each next to its own field.
- R2. THE form SHALL announce the first message, in the order building, zone, level, lot number, date, to screen readers and SHALL NOT announce the others.

Scenarios: SC-UI-07a, SC-UI-07b
Tests: T-UI-008, T-UI-009

### F-UI-08: Home screen title   (Part 1)

- R1. THE home screen SHALL show the title "Parking" as its header.

Scenarios: SC-UI-08a
Tests: T-UI-010

### F-UI-09: Empty state is centred   (Part 1)

- R1. WHILE no parking is saved THE empty state SHALL be centred in the space above the "Add parking" button.

Scenarios: SC-UI-09a
Tests: T-UI-011

### F-UI-10: Header follows the colour mode   (Part 1)

- R1. WHILE the system is in dark mode THE home screen header SHALL use the dark surface colour as background, the dark divider colour as bottom border and the dark text colour for its title.
- R2. WHILE the system is in light mode THE home screen header SHALL use the light surface, divider and text colours.

Scenarios: SC-UI-10a, SC-UI-10b
Tests: T-UI-012, T-UI-013

### F-UI-14: Sheets and the photo viewer clear the bottom inset   (Part 1, added at the start of Part 4)

- R1. THE scrolling content of every sheet (building, zone and level) SHALL end above the bottom safe-area inset: its bottom padding is the normal padding plus the inset, so the last row is never under the system navigation bar or the gesture bar (edge to edge, Android 15 and later).
- R2. THE photo viewer SHALL keep its picture and its close button inside the safe area on all four sides, using the same inset values.
- R3. WHILE no inset is known (no provider, or an inset of 0) THE padding SHALL be the normal padding.

Scenarios: SC-UI-14a, SC-UI-14b, SC-UI-14c
Tests: T-UI-029, T-UI-030, T-UI-031

### NF-UI-03: Touch targets and labels   (Part 1)

- R1. EVERY button SHALL be at least 48 dp high and wide and every button and image SHALL have an accessibility label.

Scenarios: SC-UI-03a
Tests: T-UI-004

### NF-UI-04: Theme in one file   (Part 1)

- R1. COLOURS, type sizes and spacing SHALL come from src/shared/theme and components SHALL contain no raw colour values.

- R2. A component SHALL NOT write a font size as a number; it takes the size from a type role of the theme (added in the Part 3 design check, the text field wrote 16).

Scenarios: SC-UI-04a, SC-UI-04b
Tests: T-UI-005, T-UI-014

### NF-UI-05: Two-tab shell   (Part 1, changed in Part 3)

- R1. THE app SHALL show a tab bar with the tabs Parking and Trends, in that order. Part 1 and Part 2 showed only Parking; the Trends tab arrived in Part 3.

Scenarios: SC-UI-05a
Tests: T-UI-006

### NF-UI-06: Large text   (Part 1)

- R1. WHILE the system text scale is large THE lot number field SHALL stack under the level dropdown.

Scenarios: SC-UI-06a
Tests: T-UI-007


## Architecture

### NF-ARC-01: Module borders   (Part 1)

- R1. A MODULE SHALL be used only through its index.ts; an import into another module's internals SHALL fail lint.
- R2. SCREENS SHALL NOT import repositories and services SHALL NOT import Expo.

Scenarios: SC-ARC-01a, SC-ARC-01b
Tests: T-ARC-001, T-ARC-002

### NF-ARC-02: One contract, two implementations   (Part 1)

- R1. THE SQLite repositories and the in-memory fakes SHALL pass the same contract suite.

Scenarios: SC-ARC-02a, SC-ARC-02b
Tests: T-ARC-003, T-ARC-004


## Continuous integration

### NF-CI-01: Workflow safety   (Part 1)

- R1. EVERY workflow SHALL declare read-only permissions and every third-party action SHALL be pinned to a full commit SHA.

Scenarios: SC-CI-01a
Tests: T-CI-001

### NF-CI-02: Traceability check   (Part 1)

- R1. THE traceability script SHALL fail when a requirement has no scenario or no test.

Scenarios: SC-CI-02a
Tests: T-CI-002

### NF-CI-03: APK permission check   (Part 1)

- R1. THE APK check script SHALL fail when a blocked permission, including INTERNET in a release build, is present.

Scenarios: SC-CI-03a
Tests: T-CI-003

### NF-CI-04: Dependabot   (Part 1)

- R1. THE repository SHALL configure Dependabot for npm and GitHub Actions.
- R2. DEPENDABOT SHALL open at most one version update pull request for npm and one for GitHub Actions at a time (one group each).
- R3. DEPENDABOT SHALL NOT propose version updates for packages whose version the Expo SDK sets.
- R4. EVERY github/codeql-action step SHALL use the same commit.
- R5. DEPENDABOT SHALL put the security updates of each ecosystem in one pull request, apart from the version updates.

Scenarios: SC-CI-04a
Tests: T-CI-004

### NF-CI-05: Native module versions match Expo   (Part 1)

- R1. EVERY package in package-lock.json, at any depth, that is named in Expo's bundledNativeModules.json SHALL have a version inside the range Expo lists for it.
- R2. THE range check SHALL accept the exact, tilde and caret forms and SHALL reject a version outside the range.
- R3. THE project SHALL pin react-native-worklets, react-native-reanimated and react-native-gesture-handler as direct dependencies, so a newer transitive version cannot be installed.

Scenarios: SC-CI-05a, SC-CI-05b
Tests: T-CI-005, T-CI-006

### NF-CI-06: APK permission allow list   (Part 1)

- R1. THE APK check script SHALL fail on any uses-permission that is not on its named allow list, naming the permission.
- R2. THE allow list SHALL hold only the package's own DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION, and INTERNET for a build that is not a release.
- R3. THE script SHALL ignore a permission entry marked tools:node="remove", because it is not part of the built app.

Scenarios: SC-CI-06a
Tests: T-CI-007

### NF-CI-07: APK manifest flags and exported components   (Part 1)

- R1. THE APK check script SHALL fail when the application is debuggable or allows cleartext traffic.
- R2. THE APK check script SHALL fail when the application has no dataExtractionRules or no fullBackupContent attribute.
- R3. THE APK check script SHALL fail when an activity, activity-alias, service, receiver or provider is exported (exported true, or no exported attribute and an intent filter) and is not on a named allow list that gives a reason.

Scenarios: SC-CI-07a, SC-CI-07b
Tests: T-CI-008, T-CI-009

### NF-CI-08: Build job keeps the Gradle result and its log   (Part 1)

- R1. THE build job's Gradle step SHALL write the full output to a log file and keep Gradle's exit code.
- R2. WHEN Gradle fails THE step SHALL print the "What went wrong" block as an error annotation, without printing the environment or secrets.
- R3. THE build job SHALL upload the Gradle log as an artifact when the step fails or succeeds.
- R4. THE step SHALL also show the Gradle output live in the job log (for example with tee) while keeping Gradle's exit code.

Scenarios: SC-CI-08a, SC-CI-08b
Tests: T-CI-010, T-CI-014

### NF-CI-09: mobsfscan covers the generated Android project   (Part 1)

- R1. THE mobsfscan job SHALL generate the Android project with expo prebuild and scan it as well as the source, with mobsfscan pinned to an exact version.

Scenarios: SC-CI-09a
Tests: T-CI-011

### NF-CI-10: The Maestro flow matches the screens   (Part 1)

- R1. THE Maestro flow SHALL start with `launchApp` and `clearState: true`, so every run starts from an empty app.
- R2. THE flow SHALL tap, assert and look for only text or ids that exist in `src` (a testID, an accessibility label or a visible string).
- R3. THE flow SHALL add a building by typing its name in "Filter buildings" and tapping the "Add <name>" action, then choose a level and a lot number, save, edit, delete, set Home and delete all data, in that order.
- R4. THE flow SHALL take screenshots named with the `MODE` variable at key steps, so light and dark runs do not overwrite each other.
- R5. WHEN the flow has opened the level sheet THE flow SHALL assert the text "Open air" (the first row of the sheet), scroll to the level "3" with `centerElement: true` and only then tap "3".
- R6. WHEN the flow confirms the delete dialog THE flow SHALL tap the id `android:id/button1` (the confirm button of an Android dialog) after asserting "Delete this parking?", because the form behind the dialog also has a "Delete" button. This is the only id the flow may use that is not in `src`.
- R7. DIRECTLY after `launchApp` THE flow SHALL wait with `extendedWaitUntil` for the text "No parking saved yet." to be visible, with `timeout: 90000`, and keep both `assertVisible` lines ("Parking" and "No parking saved yet.") after it, so a slow first start on a loaded emulator does not fail the flow (run 52934755346).

Scenarios: SC-CI-10a
Tests: T-CI-012, T-CI-021

### NF-CI-11: The device check runs on pull requests   (Part 1)

- R1. THE device-check workflow SHALL run on `pull_request` and on `workflow_dispatch`, keep read-only permissions and stay out of every required check list.
- R2. THE workflow SHALL run the flow once in light mode and once in dark mode and upload the screenshots whether the run passes or fails.
- R3. THE workflow's Gradle step SHALL keep Gradle's exit code, print the "What went wrong" block as an error annotation and upload the log, as the build job does (NF-CI-08).
- R4. THE workflow's Gradle step SHALL also show the output live, as the build job does.
- R5. THE emulator step SHALL use the device profile `Nexus 4` (384x640 dp, far fewer pixels than `pixel_6`), `cores: 4`, `ram-size: 4096M`, `disable-animations: true` and `script: bash scripts/device-check.sh`.
- R6. THE job `device-check` SHALL set `MAESTRO_CLI_NO_ANALYTICS` to "1", and the workflow SHALL stay optional, with no `continue-on-error` and no retry action.
- R7. THE emulator step SHALL run `scripts/device-check.sh`. The script installs the APK, sets `hide_error_dialogs` to 1 before the first `maestro test` so a system "isn't responding" dialog does not cover the app, does a first start with `am start -W` and a `pidof` check, runs the flow in light and in dark mode (both always), exits 1 on any failure, and saves `first-start-logcat.txt`, `light-logcat.txt` and `dark-logcat.txt` into `screenshots/`, which is uploaded with the screenshots. The emulator is empty and holds made-up data only. The app gets no logging. App crashes still fail the flow, because its assertions fail.
- R8. THE flow SHALL wait directly after `launchApp` for "No parking saved yet." for up to 90 seconds (NF-CI-10 R7).
- R9. THE script SHALL clear the app and wait 5 seconds before each flow run, so Android has finished removing the open app before the flow starts it again.
- Recorded reason for R9 (run 52949633952): the flow cleared the app while it was open and started it 1 s later. Android's delayed clean-up of the old task ("Destroy timeout of remove-task") came 65 ms after the new start and killed the new process, so the splash screen stayed for 90 s. The app had not run any code. In light mode the same clean-up came 308 ms before the start, and the flow passed.
- Recorded reason (run 52934755346): a "Pixel Launcher isn't responding" dialog covered the correctly rendered app (screenshot and hierarchy contain only `android:id/aerr_close` and `android:id/aerr_wait`; logcat shows MainActivity displayed after 2 s and no crash). The earlier inline boot wait, sleep and home key (K-1.13.23..25) are replaced, because the emulator action already waits for `boot_completed`, and the dialog is handled by `hide_error_dialogs` and the 90 s wait. T-CI-020 is kept and now checks the script.

Scenarios: SC-CI-11a, SC-CI-11b, SC-CI-11c, SC-CI-11d, SC-CI-11e
Tests: T-CI-013, T-CI-015, T-CI-019, T-CI-020, T-CI-022, T-CI-023, T-CI-024

### NF-CI-12: The generated MainActivity keeps the recents privacy call   (Part 1)

- R1. WHEN the build job has generated the Android project THE job SHALL fail unless the generated MainActivity.kt contains `setRecentsScreenshotEnabled(false)`.

Scenarios: SC-CI-12a
Tests: T-CI-016

### F-ICON-01: The app icon is a car on a tissue pack   (Part 1)

- R1. THE icon set SHALL be six PNG files of 1024 by 1024 px in `assets`: `icon.png`, `icon-dark.png`, `icon-tinted.png`, `adaptive-icon-foreground.png`, `adaptive-icon-monochrome.png` and `splash-icon.png`, drawn by `scripts/make-icons.mjs`, with no text.
- R2. THE three iPhone icons (`icon.png`, `icon-dark.png`, `icon-tinted.png`) SHALL be fully opaque, and `icon-tinted.png` SHALL be greyscale (red, green and blue equal in every pixel).
- R3. THE visible pixels of the two Android foreground layers SHALL lie inside the 313 px radius safe circle around the centre, and the monochrome layer SHALL use one colour with the car cut out of the pack.
- R4. `app.json` SHALL point to these files for the icon, the iPhone light, dark and tinted icons, the adaptive foreground and monochrome layers and the splash, and SHALL use #2563EB as the adaptive and splash background.
- R5. `docs/app-icon.md` SHALL explain the design, README.md SHALL link to it, and every image they reference SHALL exist.

Scenarios: SC-ICON-01a, SC-ICON-01b, SC-ICON-01c, SC-ICON-01d, SC-ICON-01e
Tests: T-ICON-001, T-ICON-002, T-ICON-003, T-ICON-004, T-ICON-005

### NF-CI-13: The device check updates the Android command-line tools   (Part 1)

- R1. THE device-check workflow SHALL update the Android command-line tools in a step named "Update the Android command-line tools" before the emulator step, so the emulator packages install completely. The step SHALL NOT compare the sdkmanager version, because the new `latest` is the Android CLI with its own version numbers (1.1.x). The proof that the tools work is that the emulator starts.
- R2. THE workflow SHALL stay out of every required check list and SHALL NOT use `continue-on-error`.
- R3. THE flow SHALL pass in light and in dark mode, and the workflow SHALL upload the screenshots as an artifact.

Scenarios: SC-CI-13a, SC-CI-13b
Tests: T-CI-017, T-CI-018

Out of scope for Part 1: photos, record expiry, trends, chips and the Trends tab (Parts 2 and 3); store release (Part 4).
