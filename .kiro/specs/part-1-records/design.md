# Part 1 design: records

Contracts, limits, constants, SQL and security rules live in SPEC.md. This file does not redefine them.

## 1. Purpose and boundaries

One installable app with no network. Part 1 builds `src/shared`, `src/features/buildings`, `src/features/parking` and the screens in `src/screens`, shown by thin routes in `src/app`. It never builds photos, trends, a server or a Trends tab.

| Module | Owns | Never does |
|---|---|---|
| src/shared/db | Database interface, expo-sqlite adapter, two connections, PRAGMAs, quick_check, migration 1 | Business rules |
| src/shared | Clock, ID generator, theme, common components | Import a feature module |
| buildings | Building and zone rules, repository interface, SQLite repository, fake, service, hooks | Read or write parkings |
| parking | Parking rules, level options, repository interface, SQLite repository, fake, service, hooks, delete all my data | Change a building or zone |
| src/app, src/screens | Routes (thin) and screens that render and call hooks | SQL, rules, repositories |

## 2. Public API per module (index.ts)

Names are the plan; the code may refine them without changing the behaviour in requirements.md.

| Module | Exports | Callers | F-IDs |
|---|---|---|---|
| buildings | `createBuildingService`, `useBuildings`, `useBuildingActions`, `Building`, `Zone`, `BuildingRepository` | screens, parking | F-BLD-01 to 06, F-ZONE-01 to 04, F-HOME-01 to 03 |
| parking | `createParkingService`, `useParkings`, `useParkingForm`, `buildLevelOptions`, `Parking`, `ParkingRepository`, `deleteAllData` | screens | F-PARK-01 to 12, F-LEVEL-01 to 08, F-DATE-01 to 04, F-ZONE-05, F-DATA-01 |
| shared/db | `openDatabases`, `startAgain`, `Database`, `runMigrations` | repositories, app root | F-DB-01 to 12 |

## 3. Errors (only codes Part 1 can emit)

| Code | When | Safe message |
|---|---|---|
| E_VALIDATION | A field is missing, too long, in the wrong shape or outside the date window | The message names the field, for example "Enter the lot number" |
| E_DUPLICATE | A building or zone name already exists | "That name is already saved." |
| E_IN_USE | A building or zone is used by a parking | "This is used by a saved parking, so it cannot be deleted." |
| E_NOT_FOUND | A building, zone or parking does not exist | "That item could not be found." |
| E_DB_DAMAGED | quick_check failed on open | "The saved data looks damaged. A copy was kept. Nothing was deleted." |

## 4. Trust boundaries

- Input comes only from the person using the phone and from links that open the app. Links may open a tab and nothing else.
- Validated on receipt: every form value (service), every route parameter (screen), every database row (strict parser before typing).
- Check order inside a service: shape and length, then existence (building, zone), then zone rules, then date window, then the write.
- The read connection (query_only) serves lists. Only repositories use the write connection.

## 5. Data

Migration 1 in SPEC.md section 5. Files owned: one SQLite file under files/SQLite. No other file in Part 1. A damaged file is copied beside the original (parking-log-damaged-copy.db), and an existing copy is never replaced. The original is removed only by "Start again" after a confirmation, together with the copy; "Delete all my data" removes the copy and its -wal and -shm files. Files are removed through the `DatabaseOpener` (`removeDatabase`, `removeDamagedCopy`), which uses `deleteDatabaseAsync` of expo-sqlite (it also removes -journal, -wal and -shm). Recovery on restart: the migration runner reads user_version and runs only pending migrations, each in one transaction.

## 6. F table

| F-ID | Requirement | Scenario file | Part |
|---|---|---|---|

| F-BLD-01 | Add a saved building | features/bld.feature | 1 |
| F-BLD-02 | Building names are unique | features/bld.feature | 1 |
| F-BLD-03 | Rename a building | features/bld.feature | 1 |
| F-BLD-04 | Delete a building | features/bld.feature | 1 |
| F-BLD-05 | Building dropdown order and filter | features/bld.feature | 1 |
| F-BLD-06 | Building list loading and error | features/bld.feature | 1.15 |
| F-ZONE-01 | Add a zone | features/zone.feature | 1 |
| F-ZONE-02 | Zone names are unique inside one building | features/zone.feature | 1 |
| F-ZONE-03 | Rename a zone | features/zone.feature | 1 |
| F-ZONE-04 | Delete a zone | features/zone.feature | 1 |
| F-ZONE-05 | Zone is required only for buildings with zones | features/zone.feature | 1 |
| F-ZONE-06 | Zone controls on the form | features/zone.feature | 1 |
| F-HOME-01 | Only one Home building | features/home.feature | 1 |
| F-HOME-02 | Remove Home | features/home.feature | 1 |
| F-HOME-03 | Home row in the building list | features/home.feature | 1 |
| F-LEVEL-01 | Level options | features/level.feature | 1 |
| F-LEVEL-02 | Open air level | features/level.feature | 1 |
| F-LEVEL-03 | Split levels A and B | features/level.feature | 1 |
| F-LEVEL-04 | Other level | features/level.feature | 1 |
| F-LEVEL-05 | Level is required | features/level.feature | 1 |
| F-LEVEL-06 | Group headings in the level list | features/level.feature | 1 |
| F-LEVEL-07 | Typed levels are saved in capitals | features/level.feature | 1 |
| F-LEVEL-08 | The A and B choice stays on one line | features/level.feature | 1 |
| F-PARK-01 | Create a parking | features/park.feature | 1 |
| F-PARK-02 | Edit a parking | features/park.feature | 1 |
| F-PARK-03 | Delete a parking | features/park.feature | 1 |
| F-PARK-04 | Building is required | features/park.feature | 1 |
| F-PARK-05 | Lot number | features/park.feature | 1 |
| F-PARK-06 | Changing the building clears the rest | features/park.feature | 1 |
| F-PARK-07 | Parking list | features/park.feature | 1 |
| F-PARK-08 | Save once | features/park.feature | 1 |
| F-PARK-09 | Unsaved changes | features/park.feature | 1 |
| F-PARK-10 | Check order | features/park.feature | 1 |
| F-PARK-11 | Save reports every problem | features/park.feature | 1 |
| F-PARK-12 | Numbered levels read "Level 3A" in the list | features/park.feature | 1 |
| F-DATE-01 | Date defaults to today | features/date.feature | 1 |
| F-DATE-02 | No future date | features/date.feature | 1 |
| F-DATE-03 | Date window of 60 days | features/date.feature | 1 |
| F-DATE-04 | Day buttons | features/date.feature | 1 |
| F-DATA-01 | Delete all my data | features/data.feature | 1 |
| F-DATA-02 | Delete all my data removes the damaged copy | features/data.feature | 1 |
| F-DB-01 | Migration 1 on a new database | features/db.feature | 1 |
| F-DB-02 | Failed migration keeps old data | features/db.feature | 1 |
| F-DB-03 | Connection settings | features/db.feature | 1 |
| F-DB-04 | Read connection cannot write | features/db.feature | 1 |
| F-DB-05 | Database enforces the rules | features/db.feature | 1 |
| F-DB-06 | Damaged database file | features/db.feature | 1 |
| F-DB-07 | Multi-row changes are transactions | features/db.feature | 1 |
| F-DB-08 | Rows are checked before use | features/db.feature | 1 |
| F-DB-09 | A failed open closes what it opened | features/db.feature | 1 |
| F-DB-10 | An existing damaged copy is kept | features/db.feature | 1 |
| F-DB-11 | Start again after a damaged database | features/db.feature | 1 |
| F-DB-12 | Try again after any other open failure | features/db.feature | 1 |
| NF-SEC-01 | Text is data, not SQL | features/sec.feature | 1 |
| NF-SEC-02 | Deleted text is gone from the files | features/sec.feature | 1 |
| NF-SEC-03 | Logs hold no parking details | features/sec.feature | 1 |
| NF-SEC-04 | Links and route parameters are untrusted | features/sec.feature | 1 |
| NF-SEC-05 | Lint rules fail on bad examples | features/sec.feature | 1 |
| NF-SEC-06 | Permissions | features/sec.feature | 1 |
| NF-SEC-07 | Backup rules | features/sec.feature | 1 |
| NF-SEC-08 | Manifest hardening | features/sec.feature | 1 |
| NF-SEC-09 | Dependencies | features/sec.feature | 1 |
| NF-SEC-10 | Plain errors and neutral app switcher | features/sec.feature | 1 |
| NF-SEC-11 | No unused permissions | features/sec.feature | 1 |
| NF-SEC-12 | Open lists are covered in the app switcher | features/sec.feature | 1 |
| NF-SEC-13 | Android recents screenshot is off | features/sec.feature | 1 |
| F-UI-01 | Empty state | features/ui.feature | 1 |
| F-UI-02 | Validation messages | features/ui.feature | 1 |
| F-UI-07 | All validation messages at once | features/ui.feature | 1 |
| F-UI-08 | Home screen title | features/ui.feature | 1 |
| F-UI-09 | Empty state is centred | features/ui.feature | 1 |
| F-UI-14 | Sheets and the photo viewer clear the bottom inset (added in Part 4) | features/ui.feature | 1 |
| NF-UI-03 | Touch targets and labels | features/ui.feature | 1 |
| NF-UI-04 | Theme in one file | features/ui.feature | 1 |
| NF-UI-05 | Two-tab shell | features/ui.feature | 1 |
| NF-UI-06 | Large text | features/ui.feature | 1 |
| NF-ARC-01 | Module borders | features/arc.feature | 1 |
| NF-ARC-02 | One contract, two implementations | features/arc.feature | 1 |
| NF-CI-01 | Workflow safety | features/ci.feature | 1 |
| NF-CI-02 | Traceability check | features/ci.feature | 1 |
| NF-CI-03 | APK permission check | features/ci.feature | 1 |
| NF-CI-04 | Dependabot | features/ci.feature | 1 |
| NF-CI-05 | Native module versions match Expo | features/ci.feature | 1 |
| NF-CI-06 | APK permission allow list | features/ci.feature | 1 |
| NF-CI-07 | APK manifest flags and exported components | features/ci.feature | 1 |
| NF-CI-08 | Build job keeps the Gradle result and its log | features/ci.feature | 1 |
| NF-CI-09 | mobsfscan covers the generated Android project | features/ci.feature | 1 |
| NF-CI-10 | The Maestro flow matches the screens | features/ci.feature | 1 |
| NF-CI-11 | The device check runs on pull requests | features/ci.feature | 1 |
| NF-CI-12 | The generated MainActivity keeps the recents privacy call | features/ci.feature | 1 |
| NF-CI-13 | The device check updates the Android command-line tools | features/ci.feature | 1 |
| F-ICON-01 | The app icon is a car on a tissue pack | features/icon.feature | 1 |

## 7. T table

| T-ID | F-ID | Scenario | Level | Description |
|---|---|---|---|---|
| T-BLD-001 | F-BLD-01 | SC-BLD-01a | service | Adding "  Mall   One " saves the name "Mall One" with a new UUID |
| T-BLD-002 | F-BLD-01 | SC-BLD-01b | service | An empty name and an 81-character name are refused with E_VALIDATION; 80 characters are accepted |
| T-BLD-003 | F-BLD-01 | SC-BLD-01c | service | A new database holds no buildings and no zones |
| T-BLD-004 | F-BLD-01 | SC-BLD-01d | contract | The SQLite repository and the in-memory fake add and list buildings the same way |
| T-BLD-005 | F-BLD-02 | SC-BLD-02a | service | "mall one" and " MALL  ONE " are refused when "Mall One" exists |
| T-BLD-006 | F-BLD-02 | SC-BLD-02b | service | Renaming a building to a different case of its own name is allowed |
| T-BLD-007 | F-BLD-02 | SC-BLD-02c | contract | The database refuses two names that differ only by case |
| T-BLD-008 | F-BLD-03 | SC-BLD-03a | service | After a rename an existing parking record shows the new building name |
| T-BLD-009 | F-BLD-03 | SC-BLD-03b | service | A rename to an existing name is refused and the old name stays |
| T-BLD-010 | F-BLD-04 | SC-BLD-04a | service | An unused building is deleted together with its zones |
| T-BLD-011 | F-BLD-04 | SC-BLD-04b | service | A building used by a parking is refused with E_IN_USE and stays |
| T-BLD-012 | F-BLD-04 | SC-BLD-04c | component | The refused delete shows a plain explanation |
| T-BLD-013 | F-BLD-05 | SC-BLD-05a | service | Order is Home, then most recently used, then never-used newest first |
| T-BLD-014 | F-BLD-05 | SC-BLD-05b | service | The filter matches ignoring case and extra spaces |
| T-BLD-015 | F-BLD-05 | SC-BLD-05c | service | "Add <name>" is offered only when no building has exactly that name |
| T-BLD-016 | F-BLD-05 | SC-BLD-05d | component | Tapping "Add <name>" saves the building and selects it |
| T-BLD-017 | F-BLD-06 | SC-BLD-06a | component | While loading the sheet shows placeholders and neither the empty text nor "Set home" |
| T-BLD-018 | F-BLD-06 | SC-BLD-06b | component | A failed read shows the plain message and "Try again" reads again |
| T-ZONE-001 | F-ZONE-01 | SC-ZONE-01a | service | A zone is added with a new UUID and a normalised name |
| T-ZONE-002 | F-ZONE-01 | SC-ZONE-01b | service | Adding the first zone leaves older records with no zone |
| T-ZONE-003 | F-ZONE-01 | SC-ZONE-01c | service | An empty zone name and a 31-character zone name are refused; 30 characters are accepted |
| T-ZONE-004 | F-ZONE-02 | SC-ZONE-02a | service | A duplicate zone name in one building is refused with E_DUPLICATE |
| T-ZONE-005 | F-ZONE-02 | SC-ZONE-02b | service | The same zone name in two buildings is accepted |
| T-ZONE-006 | F-ZONE-02 | SC-ZONE-02c | contract | The database refuses a duplicate zone name inside one building |
| T-ZONE-007 | F-ZONE-03 | SC-ZONE-03a | service | After a zone rename an existing parking record shows the new zone name |
| T-ZONE-008 | F-ZONE-03 | SC-ZONE-03b | service | A zone rename to a duplicate name is refused |
| T-ZONE-009 | F-ZONE-04 | SC-ZONE-04a | service | An unused zone is deleted |
| T-ZONE-010 | F-ZONE-04 | SC-ZONE-04b | service | A zone used by a parking is refused with E_IN_USE |
| T-ZONE-011 | F-ZONE-04 | SC-ZONE-04c | component | The refused zone delete shows a plain explanation |
| T-ZONE-012 | F-ZONE-05 | SC-ZONE-05a | service | A building with zones refuses a parking with no zone |
| T-ZONE-013 | F-ZONE-05 | SC-ZONE-05b | service | A building without zones accepts a parking with no zone |
| T-ZONE-014 | F-ZONE-05 | SC-ZONE-05c | service | A zone from another building is refused |
| T-ZONE-015 | F-ZONE-05 | SC-ZONE-05d | contract | The database refuses a parking whose zone belongs to another building |
| T-ZONE-016 | F-ZONE-06 | SC-ZONE-06a | component | The Zone dropdown and its "Add zone" row show only when the building has zones |
| T-ZONE-017 | F-ZONE-06 | SC-ZONE-06b | component | A building without zones shows the small "Add zone" action |
| T-ZONE-018 | F-ZONE-06 | SC-ZONE-06c | component | Each zone has rename and delete actions |
| T-ZONE-019 | F-ZONE-04 | SC-ZONE-04d | component | Deleting a zone asks first, and only Delete removes it |
| T-HOME-001 | F-HOME-01 | SC-HOME-01a | service | Setting a new Home clears the old one and keeps both buildings |
| T-HOME-002 | F-HOME-01 | SC-HOME-01b | contract | The database refuses two Home buildings |
| T-HOME-003 | F-HOME-01 | SC-HOME-01c | contract | A failed Home change leaves the old Home in place |
| T-HOME-004 | F-HOME-02 | SC-HOME-02a | service | Removing Home leaves the building saved and no building is Home |
| T-HOME-005 | F-HOME-03 | SC-HOME-03a | component | The Home row shows at the top with a home icon |
| T-HOME-006 | F-HOME-03 | SC-HOME-03b | component | With no Home the top row reads "Set home" |
| T-HOME-007 | F-HOME-03 | SC-HOME-03c | component | Choosing Home selects the building and leaves zone, level and lot empty |
| T-HOME-008 | F-HOME-01 | SC-HOME-01d | service | Adding a building as Home is one transaction and a failure leaves no new building |
| T-LEVEL-001 | F-LEVEL-01 | SC-LEVEL-01a | service | Recent levels come first, most recent first, at most 5, without repeats |
| T-LEVEL-002 | F-LEVEL-01 | SC-LEVEL-01b | service | After the recent levels the order is Open air, B1, B2, B2M, B3, B4, B5, 1 to 21, Other |
| T-LEVEL-003 | F-LEVEL-01 | SC-LEVEL-01c | component | The dropdown shows the options in that order |
| T-LEVEL-004 | F-LEVEL-02 | SC-LEVEL-02a | service | Open air is stored as OPEN_AIR and displayed as "Open air" |
| T-LEVEL-005 | F-LEVEL-03 | SC-LEVEL-03a | service | Levels 3, 3A and 3B are saved as three different values |
| T-LEVEL-006 | F-LEVEL-03 | SC-LEVEL-03b | component | The A and B choice shows for levels 1 to 21 only |
| T-LEVEL-007 | F-LEVEL-04 | SC-LEVEL-04a | service | An Other level of 20 characters is accepted and 21 is refused |
| T-LEVEL-008 | F-LEVEL-04 | SC-LEVEL-04b | component | Picking Other shows the text field |
| T-LEVEL-009 | F-LEVEL-05 | SC-LEVEL-05a | service | A parking with no level is refused |
| T-LEVEL-010 | F-LEVEL-06 | SC-LEVEL-06a | component | The level list has the headings Used here, Open air, Basement, Levels and Other above their groups |
| T-LEVEL-011 | F-LEVEL-06 | SC-LEVEL-06b | component | With no level used before there is no Used here heading |
| T-LEVEL-012 | F-LEVEL-07 | SC-LEVEL-07a | service | Levels "3a", " 3A " and "3A" are saved as "3A" and "mezzanine  2" as "MEZZANINE 2" |
| T-LEVEL-013 | F-LEVEL-07 | SC-LEVEL-07b | service | The 20 character limit applies after repeated spaces are reduced |
| T-LEVEL-014 | F-LEVEL-08 | SC-LEVEL-08a | component | At 390 dp and normal text size the none, A and B choice does not wrap and shares the width |
| T-PARK-001 | F-PARK-01 | SC-PARK-01a | service | A valid parking is stored with building, zone, level, lot, date, id and created time |
| T-PARK-002 | F-PARK-01 | SC-PARK-01b | contract | The SQLite repository and the fake create, read and list parkings the same way |
| T-PARK-003 | F-PARK-02 | SC-PARK-02a | service | An edit keeps the id and changes the values |
| T-PARK-004 | F-PARK-02 | SC-PARK-02b | service | Editing a missing parking returns E_NOT_FOUND |
| T-PARK-005 | F-PARK-03 | SC-PARK-03a | service | A confirmed delete removes the parking |
| T-PARK-006 | F-PARK-03 | SC-PARK-03b | component | Cancelling the delete confirmation keeps the parking |
| T-PARK-007 | F-PARK-04 | SC-PARK-04a | service | A parking with no building is refused with E_VALIDATION |
| T-PARK-008 | F-PARK-04 | SC-PARK-04b | service | A parking for an unknown building is refused with E_NOT_FOUND |
| T-PARK-009 | F-PARK-04 | SC-PARK-04c | contract | The database refuses a parking whose building does not exist |
| T-PARK-010 | F-PARK-05 | SC-PARK-05a | service | "A-12" and "007" are stored unchanged and surrounding spaces are trimmed |
| T-PARK-011 | F-PARK-05 | SC-PARK-05b | service | An empty lot and a 21-character lot are refused |
| T-PARK-012 | F-PARK-05 | SC-PARK-05c | contract | The database refuses a lot number over 20 characters |
| T-PARK-013 | F-PARK-06 | SC-PARK-06a | component | Changing the building clears zone, level and lot number |
| T-PARK-014 | F-PARK-06 | SC-PARK-06b | component | Choosing the same building again keeps them |
| T-PARK-015 | F-PARK-07 | SC-PARK-07a | service | Parkings are grouped by month, newest month first |
| T-PARK-016 | F-PARK-07 | SC-PARK-07b | component | A row reads "Green Zone, B2, Lot 145" with the date "Thu 31 Dec 2026" |
| T-PARK-017 | F-PARK-07 | SC-PARK-07c | component | Tapping a row opens the edit screen |
| T-PARK-018 | F-PARK-08 | SC-PARK-08a | component | A double tap on Save stores one record |
| T-PARK-019 | F-PARK-09 | SC-PARK-09a | component | Leaving with changes asks for confirmation |
| T-PARK-020 | F-PARK-09 | SC-PARK-09b | component | Leaving without changes does not ask |
| T-PARK-021 | F-PARK-10 | SC-PARK-10a | service | Shape checks run before the zone rules |
| T-PARK-022 | F-PARK-11 | SC-PARK-11a | service | A parking with a missing building, level and lot is refused with all three problems listed, level first |
| T-PARK-023 | F-PARK-12 | SC-PARK-12a | component | A row for level 3A reads "Level 3A, Lot 12" and its spoken label says the same |
| T-PARK-024 | F-PARK-12 | SC-PARK-12b | component | Rows for B2, Open air and a typed level keep their wording |
| T-DATE-001 | F-DATE-01 | SC-DATE-01a | service | The default date is today's local date |
| T-DATE-002 | F-DATE-01 | SC-DATE-01b | service | At 00:30 local time in UTC+8 the date is the local day, not the UTC day |
| T-DATE-003 | F-DATE-02 | SC-DATE-02a | service | Tomorrow is refused and today is accepted |
| T-DATE-004 | F-DATE-03 | SC-DATE-03a | service | Day 60 before today is accepted and day 61 is refused |
| T-DATE-005 | F-DATE-03 | SC-DATE-03b | service | An edit that keeps an old date is accepted |
| T-DATE-006 | F-DATE-04 | SC-DATE-04a | component | Previous and next buttons change the date by one day |
| T-DATE-007 | F-DATE-04 | SC-DATE-04b | component | The next-day button is disabled on today |
| T-DATE-008 | F-DATE-04 | SC-DATE-04c | unit | Moving a day across the year end works both ways |
| T-DATA-001 | F-DATA-01 | SC-DATA-01a | service | After delete all, no row remains in any table |
| T-DATA-002 | F-DATA-01 | SC-DATA-01b | service | A failure during delete all rolls back and keeps the data |
| T-DATA-003 | F-DATA-01 | SC-DATA-01c | component | The confirmation text mentions the phone's backup and cancelling changes nothing |
| T-DATA-004 | F-DATA-01 | SC-DATA-01d | component | The button sits at the bottom of the building list |
| T-DATA-005 | F-DATA-01 | SC-DATA-01e | service | A checkpoint that stays busy is reported, not treated as success |
| T-DATA-006 | F-DATA-01 | SC-DATA-01f | service | A busy checkpoint is tried again and succeeds when the reader is done |
| T-DATA-007 | F-DATA-02 | SC-DATA-02a | service | Delete all removes the damaged copy and its -wal and -shm files |
| T-DATA-008 | F-DATA-02 | SC-DATA-02b | service | A copy that cannot be removed is reported, not treated as success |
| T-DATA-009 | F-DATA-02 | SC-DATA-02c | service | With no copy, or only some of its files, delete all succeeds |
| T-DB-001 | F-DB-01 | SC-DB-01a | contract | A new database gets the three tables, two indexes and user_version 1 |
| T-DB-002 | F-DB-01 | SC-DB-01b | contract | Opening again runs nothing and keeps the data |
| T-DB-003 | F-DB-02 | SC-DB-02a | contract | A failing migration step leaves the old tables, rows and user_version intact |
| T-DB-004 | F-DB-03 | SC-DB-03a | contract | Both connections report foreign_keys 1 and trusted_schema 0 |
| T-DB-005 | F-DB-03 | SC-DB-03b | contract | The write connection reports secure_delete 1 |
| T-DB-006 | F-DB-04 | SC-DB-04a | contract | An insert on the read connection fails and changes nothing |
| T-DB-007 | F-DB-05 | SC-DB-05a | contract | Every table is STRICT and a wrong type is refused |
| T-DB-008 | F-DB-05 | SC-DB-05b | contract | Untrimmed or over-long values and badly shaped dates are refused by CHECK constraints |
| T-DB-009 | F-DB-06 | SC-DB-06a | contract | A damaged file is copied, reported as E_DB_DAMAGED and left in place |
| T-DB-010 | F-DB-07 | SC-DB-07a | contract | A change of several rows that fails half way leaves no partial change |
| T-DB-011 | F-DB-08 | SC-DB-08a | unit | A row with a wrong type or length is rejected by the row parser |
| T-DB-012 | F-DB-06 | SC-DB-06b | contract | A failing open that is not a failed quick_check is not damage and keeps no copy |
| T-DB-013 | F-DB-06 | SC-DB-06c | contract | When the copy fails the message does not say a copy was kept |
| T-DB-014 | F-DB-09 | SC-DB-09a | contract | A failing read open closes the write connection |
| T-DB-015 | F-DB-09 | SC-DB-09b | contract | Failing write settings close the write connection |
| T-DB-016 | F-DB-10 | SC-DB-10a | contract | An existing damaged copy is not replaced on a later launch |
| T-DB-017 | F-DB-11 | SC-DB-11c | contract | Start again removes the damaged file and copy and a new empty database opens |
| T-DB-018 | F-DB-11 | SC-DB-11d | contract | When the damaged file cannot be removed Start again reports it and keeps the copy |
| T-DB-019 | F-DB-11 | SC-DB-11a | component | The damaged-database screen shows Start again and no Try again |
| T-DB-020 | F-DB-11 | SC-DB-11b | component | Start again asks first with the plain warning, and cancelling changes nothing |
| T-DB-021 | F-DB-12 | SC-DB-12a | component | Any other open failure shows Try again and no Start again |
| T-DB-022 | F-DB-12 | SC-DB-12b | component | Try again opens the database again and the app opens |
| T-DB-023 | F-DB-12 | SC-DB-12c | contract | Opening again after a non-damage failure removes and changes no file |
| T-DB-024 | F-DB-11 | SC-DB-11e | contract | When the copy cannot be removed after the database was, Start again reports E_DB_DAMAGED with the plain message |
| T-DB-025 | F-DB-11 | SC-DB-11e | component | After such a failure the screen shows Start again and no Try again, and the app stays closed |
| T-DB-026 | F-DB-11 | SC-DB-11f | adapter | With the main file missing, the Expo opener still removes -journal, -wal and -shm, for the database and for the copy |
| T-DB-027 | F-DB-11 | SC-DB-11g | adapter | The Expo opener reports a file that is in use and any other error that is not "not found" |
| T-DB-028 | F-DB-10 | SC-DB-10b | adapter | A backup that fails part way leaves no copy file |
| T-DB-029 | F-DB-10 | SC-DB-10c | adapter | The existence check says no for an empty file, yes for tables and yes for an unreadable file |
| T-SEC-001 | NF-SEC-01 | SC-SEC-01a | contract | The lot number "'; DROP TABLE parking; --" is stored and read back as plain text |
| T-SEC-002 | NF-SEC-02 | SC-SEC-02a | contract | After deleting a parking its text is not found in the file or -wal |
| T-SEC-003 | NF-SEC-02 | SC-SEC-02b | contract | After deleting a building and its zones their text is not found |
| T-SEC-004 | NF-SEC-02 | SC-SEC-02c | contract | After delete all no readable text from any record remains |
| T-SEC-005 | NF-SEC-03 | SC-SEC-03a | component | A full add, edit and delete flow writes nothing from those fields to console |
| T-SEC-006 | NF-SEC-03 | SC-SEC-03b | lint | The no-console rule fails on a console call in src |
| T-SEC-007 | NF-SEC-04 | SC-SEC-04a | component | A link to the add or edit route with values fills nothing and changes nothing |
| T-SEC-008 | NF-SEC-04 | SC-SEC-04b | component | An invalid edit id shows a plain not-found screen |
| T-SEC-009 | NF-SEC-05 | SC-SEC-05a | lint | A bad example using fetch, XMLHttpRequest or WebSocket fails |
| T-SEC-010 | NF-SEC-05 | SC-SEC-05b | lint | A bad example importing expo-sqlite in a screen or service fails |
| T-SEC-011 | NF-SEC-05 | SC-SEC-05c | lint | A bad example that builds SQL with a template or concatenation fails |
| T-SEC-012 | NF-SEC-05 | SC-SEC-05d | lint | A bad example importing expo-media-library fails |
| T-SEC-013 | NF-SEC-06 | SC-SEC-06a | config | The blocked permission list is complete and prefixed |
| T-SEC-014 | NF-SEC-06 | SC-SEC-06b | config | INTERNET is blocked for a release build and allowed for a development build |
| T-SEC-015 | NF-SEC-07 | SC-SEC-07a | config | The data extraction rules XML includes only files/SQLite for cloud backup and requires encryption capability |
| T-SEC-016 | NF-SEC-07 | SC-SEC-07b | config | fullBackupContent requires clientSideEncryption and device-transfer includes the database and the photos |
| T-SEC-017 | NF-SEC-07 | SC-SEC-07c | config | iOS file sharing keys are absent |
| T-SEC-018 | NF-SEC-08 | SC-SEC-08a | config | Only the launcher activity is exported and cleartext is off |
| T-SEC-019 | NF-SEC-08 | SC-SEC-08b | config | Release shrinking is on and the iOS data protection entitlement is Complete |
| T-SEC-020 | NF-SEC-09 | SC-SEC-09a | script | package.json has exact versions only, overrides at any depth included, and the lockfile uses every override |
| T-SEC-021 | NF-SEC-09 | SC-SEC-09b | script | No dependency name matches the analytics, ads or crash-reporting deny list |
| T-SEC-022 | NF-SEC-10 | SC-SEC-10a | component | Error messages for each error code contain no technical detail |
| T-SEC-023 | NF-SEC-10 | SC-SEC-10b | component | The cover shows when the app state is inactive or background |
| T-SEC-024 | NF-SEC-11 | SC-SEC-11a | config | VIBRATE and WRITE_EXTERNAL_STORAGE are blocked for release and development builds |
| T-SEC-025 | NF-SEC-12 | SC-SEC-12a | component | An open sheet shows the cover while the app is inactive and loses it when active |
| T-SEC-026 | NF-SEC-13 | SC-SEC-13a | config | MainActivity gets one guarded setRecentsScreenshotEnabled(false) call and no FLAG_SECURE |
| T-SEC-027 | NF-SEC-13 | SC-SEC-13b | config | The launcher activity has an empty taskAffinity |
| T-UI-001 | F-UI-01 | SC-UI-01a | component | An empty database shows the sentence and the button |
| T-UI-002 | F-UI-02 | SC-UI-02a | component | An empty lot shows "Enter the lot number" beside the field |
| T-UI-003 | F-UI-02 | SC-UI-02b | component | Validation messages are announced as alerts |
| T-UI-008 | F-UI-07 | SC-UI-07a | component | Saving an empty form shows the building, level and lot messages at once, each beside its field |
| T-UI-009 | F-UI-07 | SC-UI-07b | component | Only the first message is announced, once |
| T-UI-010 | F-UI-08 | SC-UI-08a | component | The home screen declares a header titled "Parking" |
| T-UI-011 | F-UI-09 | SC-UI-09a | component | The empty state fills the space above the button and centres its content |
| T-UI-012 | F-UI-10 | SC-UI-10a | component | In dark mode the header uses the dark surface, divider and text colours |
| T-UI-013 | F-UI-10 | SC-UI-10b | component | In light mode the header uses the light surface, divider and text colours |
| T-UI-029 | F-UI-14 | SC-UI-14a | component | With a bottom inset of 48 the content of a sheet has bottom padding of space.s4 plus 48 |
| T-UI-030 | F-UI-14 | SC-UI-14b | component | With insets of 48 the photo viewer pads its picture and header by those insets, bottom included |
| T-UI-031 | F-UI-14 | SC-UI-14c | component | Without a provider, or with an inset of 0, the sheet padding stays space.s4 |
| T-UI-004 | NF-UI-03 | SC-UI-03a | component | All buttons on the screens have a label and a minimum 48 dp target |
| T-UI-005 | NF-UI-04 | SC-UI-04a | script | No raw colour literal exists outside src/shared/theme |
| T-UI-014 | NF-UI-04 | SC-UI-04b | script | No font size number is written outside src/shared/theme |
| T-UI-006 | NF-UI-05 | SC-UI-05a | component | The tab bar shows the Parking and Trends tabs |
| T-UI-007 | NF-UI-06 | SC-UI-06a | component | At font scale 2 the lot field stacks below the level |
| T-ARC-001 | NF-ARC-01 | SC-ARC-01a | lint | A bad example importing another module's internals fails |
| T-ARC-002 | NF-ARC-01 | SC-ARC-01b | lint | A bad example with a service importing expo or a screen importing a repository fails |
| T-ARC-003 | NF-ARC-02 | SC-ARC-02a | contract | The buildings contract suite runs on SQLite and on the fake |
| T-ARC-004 | NF-ARC-02 | SC-ARC-02b | contract | The parking contract suite runs on SQLite and on the fake |
| T-CI-001 | NF-CI-01 | SC-CI-01a | script | Each workflow file has read-only permissions and no unpinned third-party action |
| T-CI-002 | NF-CI-02 | SC-CI-02a | script | The script passes on this repository and fails on a sample with a missing test |
| T-CI-003 | NF-CI-03 | SC-CI-03a | script | The script fails on a sample manifest with a blocked permission and passes on a clean one |
| T-CI-004 | NF-CI-04 | SC-CI-04a | script | dependabot.yml covers npm and github-actions, with one group for version updates and one for security updates each, leaves Expo-managed versions alone, and every codeql-action step uses the same commit |
| T-CI-005 | NF-CI-05 | SC-CI-05a | script | Every locked package named by Expo's bundledNativeModules.json, at any depth, is inside Expo's range, and the three native packages are direct exact dependencies |
| T-CI-006 | NF-CI-05 | SC-CI-05b | script | The range check accepts exact, tilde and caret matches and rejects versions outside them |
| T-CI-007 | NF-CI-06 | SC-CI-06a | script | The APK check fails on a permission off the allow list, ignores tools:node="remove" entries and accepts the package's own dynamic receiver permission |
| T-CI-008 | NF-CI-07 | SC-CI-07a | script | The APK check fails on debuggable, cleartext, or a missing backup rule reference |
| T-CI-009 | NF-CI-07 | SC-CI-07b | script | The APK check fails on an exported component that is not on the allow list and passes on the launcher |
| T-CI-010 | NF-CI-08 | SC-CI-08a | script | The build job's Gradle step keeps the exit code, emits an error annotation and uploads the log |
| T-CI-011 | NF-CI-09 | SC-CI-09a | script | The mobsfscan job runs prebuild and scans the generated project with a pinned mobsfscan |
| T-CI-012 | NF-CI-10 | SC-CI-10a | script | Every tapOn, assertVisible and id in the Maestro flow exists in src, it starts with a clean launch, runs the seven actions in order and names screenshots with MODE; it asserts "Open air", scrolls to "3" with centerElement before tapping it, and confirms the delete dialog with android:id/button1 (the only id allowed that is not in src); directly after the launch it has `extendedWaitUntil` visible "No parking saved yet." with `timeout: 90000`, followed by both assertVisible lines |
| T-CI-014 | NF-CI-08 | SC-CI-08b | script | The build job's Gradle step pipes through tee and keeps the exit code |
| T-CI-015 | NF-CI-11 | SC-CI-11b | script | The device check's Gradle step pipes through tee and keeps the exit code |
| T-CI-016 | NF-CI-12 | SC-CI-12a | script | The build job greps the generated MainActivity.kt for setRecentsScreenshotEnabled(false) |
| T-CI-013 | NF-CI-11 | SC-CI-11a | script | The device check runs on pull_request and workflow_dispatch, uploads screenshots with if: always() and keeps the Gradle exit code, error annotation and log |
| T-CI-019 | NF-CI-11 | SC-CI-11c | script | The emulator step has `profile: Nexus 4`, `cores: 4`, `ram-size: 4096M`, `disable-animations: true` and `script: bash scripts/device-check.sh`, the job sets `MAESTRO_CLI_NO_ANALYTICS: "1"`, and the workflow has no continue-on-error and no retry action |
| T-CI-020 | NF-CI-11 | SC-CI-11d | script | In scripts/device-check.sh, `hide_error_dialogs 1` comes before the first `maestro test`; it runs `am start -W`, a `pidof` check and `logcat -c` before each flow run; the workflow uses the emulator action (which waits for boot itself) and has no continue-on-error |
| T-CI-017 | NF-CI-13 | SC-CI-13a | script | The device check has the step "Update the Android command-line tools" before the emulator step, installing cmdline-tools 19.0 and latest, testing avdmanager, extending the path, and not comparing any sdkmanager version (the new latest is the Android CLI and reports 1.1.x; the emulator starting is the proof) |
| T-CI-018 | NF-CI-13 | SC-CI-13b | script | The device check has no continue-on-error, runs on pull_request and uploads the screenshots |
| T-CI-021 | NF-CI-10 | SC-CI-10a | script | The step right after `launchApp` in the flow is `extendedWaitUntil` visible "No parking saved yet." with `timeout: 90000`, and both assertVisible lines follow it |
| T-CI-022 | NF-CI-11 | SC-CI-11e | script | scripts/device-check.sh loops over `light dark`, nothing in the loop stops the second mode, failures set `failed=1`, the app is cleared with a 5 s wait before each flow run, and the script ends with `exit "$failed"` |
| T-CI-023 | NF-CI-11 | SC-CI-11d | script | scripts/device-check.sh uses `set -uo pipefail`, saves first-start, light and dark logcat into screenshots, and stops with `adb install parking-log-test.apk \|\| exit 1` |
| T-CI-024 | NF-CI-11 | SC-CI-11e | script | scripts/device-check.sh run with stand-in adb and maestro: all pass gives exit 0; a failed light run still runs dark and gives exit 1; an app that is not running after the first start gives exit 1 and an ::error line; a failed install gives exit 1 |
| T-ICON-001 | F-ICON-01 | SC-ICON-01a | config | The six icon files are 1024 by 1024 px |
| T-ICON-002 | F-ICON-01 | SC-ICON-01b | config | The three iPhone icons have no transparent pixel |
| T-ICON-003 | F-ICON-01 | SC-ICON-01c | config | The tinted icon is greyscale |
| T-ICON-004 | F-ICON-01 | SC-ICON-01d | config | The Android layers are inside the 313 px safe circle and the monochrome layer is one colour with the car cut out |
| T-ICON-005 | F-ICON-01 | SC-ICON-01e | config | app.json, docs/app-icon.md and README.md match the images |

Levels: unit (pure function), contract (SQL on node:sqlite and the fake, same suite), service (injected repository, clock and ID generator), component (screen or hook with Testing Library), lint (ESLint rule on a bad example), config (app config and plugin output), script (repository check script).
