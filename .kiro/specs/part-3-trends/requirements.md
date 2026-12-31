# Part 3 requirements: trends

Source of truth for contracts, limits and constants is SPEC.md. This file only lists requirements, their scenarios and their planned tests. Nothing here redefines a value.

## ID format (read by scripts/check-traceability.mjs)

- A requirement starts with a line `### F-<AREA>-<nn>: <title>   (Part 3)` or `### NF-<AREA>-<nn>: <title>   (Part 3)`. AREA is 2 to 5 capital letters.
- Each requirement block holds exactly one line `Scenarios: <SC-ids, comma separated>` and one line `Tests: <T-ids, comma separated>`.
- Scenario ID: `SC-<AREA>-<nn><letter>`, for example `SC-TREND-04a`. Its Gherkin scenario in `.kiro/specs/part-3-trends/features/<area>.feature` carries the tags `@F-<AREA>-<nn>` (or `@NF-...`) and `@SC-<AREA>-<nn><letter>`.
- Test ID: `T-<AREA>-<nnn>`. The test name starts with the ID, for example `it('T-TREND-021: ...')`, written as a plain `it(` or `test(` call (a test built by `it.each` is not found by the script). Each T-ID covers exactly one requirement and one scenario. design.md section 9 maps files to tests. A requirement may list tests of another area when the check lives there (F-EXP-04 lists a repository test written as T-EXP-019, NF-UI-11 lists three screen tests).
- Every requirement has at least one scenario and one test. Numbers are never reused. Part 3 continues the numbering of Parts 1 and 2: F-DB-16 and up, F-DATA-04, NF-ARC-04 and up, NF-CI-15, NF-SEC-21 and up, NF-UI-11, T-DB-040 and up, T-DATA-020, T-ARC-010, T-CI-030, T-SEC-050 and up, T-UI-020. New areas: TREND, SCORE, EXP, CHIP, FIX. Test numbers inside an area may skip.
- The traceability script reads every folder in `.kiro/specs` together, so a test of one Part is never reported as unlisted.
- No new error code is added. A failed clean-up is an ordinary error that the screen does not show.

Areas: TREND (Trends tab), SCORE (strength and trend), EXP (record expiry and memory), CHIP (form chips), DB (Database), DATA (Delete all data), SEC (Security), ARC (Architecture), UI (Look), CI (Continuous integration), FIX (the two fixes at the start of Part 3).

Part 1 and Part 2 tests that Part 3 changes on purpose (the code batch updates them together with the code, each in its own commit):
- T-UI-006 (the tab bar now shows Parking and Trends) and NF-UI-05 (two tabs).
- T-DB-001, T-DB-002 and T-DB-003 (user_version is now 3, four tables become five, the index list gets `building_memory_level_idx`), and T-DB-030, T-DB-031, T-DB-032 (the migration list is 1, 2, 3 and a version 1 database ends at 3).
- T-DATA-001 to T-DATA-011 only if the table list they count changes; `deleteAllData` keeps its three parameters.
- The helpers `tests/helpers/app.ts` (`toServices`) and `tests/helpers/photo-app.ts` (`toPhotoServices`): `AppServices` gains `trends` and `expiry`, so each helper builds them. `createFakeData` gains `memory`.
- T-PHOTO-096 and the screen tests that render the parking list: the list also starts the record clean-up and shows the line "Records are kept for 60 days."; these tests keep their assertions.
- T-CI-012 (every text of the flow exists in src) runs on the longer flow without change.

## Trends tab

### F-TREND-01: The Trends tab   (Part 3)

- R1. THE tab bar SHALL show two tabs, "Parking" and "Trends", in that order, each with a header of its own name.
- R2. THE route `src/app/(tabs)/trends.tsx` SHALL be one thin file that renders `src/screens/trends.tsx`.

Scenarios: SC-TREND-01a, SC-TREND-01b
Tests: T-TREND-001, T-TREND-002

### F-TREND-02: The 4 and 8 week ranges   (Part 3)

- R1. THE ranges SHALL be the entries of one list, RANGE_DAYS: 28 and 56 days including today.
- R2. A parking on day 28 or day 56 counted back from today (today is day 1) SHALL belong to the range; one day earlier SHALL not.
- R3. A parking after today SHALL not be counted.

Scenarios: SC-TREND-02a, SC-TREND-02b, SC-TREND-02c
Tests: T-TREND-003, T-TREND-004, T-TREND-005

### F-TREND-03: The two figures   (Part 3)

- R1. THE screen SHALL show the total number of parkings in the range and the number of different buildings.
- R2. A building SHALL be counted by its UUID, so a renamed building counts once and shows its current name.

Scenarios: SC-TREND-03a, SC-TREND-03b
Tests: T-TREND-006, T-TREND-007

### F-TREND-04: Bars per week   (Part 3)

- R1. THE chart SHALL have exactly 4 bars for 4 weeks and 8 bars for 8 weeks, each a 7-day block, the last block ending today.
- R2. EACH bar SHALL show its count and, under it, the block start date such as "18 May". Empty weeks SHALL show 0.
- R3. A range that crosses a year end SHALL keep its blocks and dates.

Scenarios: SC-TREND-04a, SC-TREND-04b, SC-TREND-04c, SC-TREND-04d
Tests: T-TREND-008, T-TREND-009, T-TREND-010, T-TREND-011

### F-TREND-05: Most used buildings   (Part 3)

- R1. THE list SHALL show at most TOP_BUILDINGS (5) buildings with their counts, the busiest first.
- R2. BUILDINGS with the same count SHALL be ordered alphabetically, ignoring case.
- R3. EACH row SHALL carry the building name, the count and the Home mark of the building.

Scenarios: SC-TREND-05a, SC-TREND-05b, SC-TREND-05c
Tests: T-TREND-012, T-TREND-013, T-TREND-014

### F-TREND-06: The trends service   (Part 3)

- R1. THE service SHALL take today from the injected clock and offer overview(days), usualLevels() and chips(buildingId).
- R2. THE cards SHALL list every saved building with a visit or a memory, Home first, then the most recently used. A building with neither SHALL have no card.
- R3. A card SHALL hold at most TOP_LEVELS (3) lines and fewer when the building has fewer levels. No line SHALL hold a lot number.
- R4. THE cards SHALL not depend on the range.

Scenarios: SC-TREND-06a, SC-TREND-06b, SC-TREND-06c, SC-TREND-06d
Tests: T-TREND-015, T-TREND-016, T-TREND-017, T-TREND-018

### F-TREND-07: The trends reader   (Part 3)

- R1. THE ParkingReader SHALL list every parking oldest first (date, then time added) with the current building and zone names, the Home mark, level and dates, and no lot number.
- R2. THE MemoryReader SHALL list the stored memory with the building and zone names.
- R3. THE SQLite reader and the fake SHALL pass the same contract suite.

Scenarios: SC-TREND-07a, SC-TREND-07b
Tests: T-TREND-019, T-TREND-020

### F-TREND-08: The Trends screen   (Part 3)

- R1. THE screen SHALL open on 4 weeks with the radios "4 weeks" and "8 weeks"; choosing one SHALL redraw figures, bars and the building list.
- R2. EACH bar SHALL be one element labelled "Week from <date>, <n> parkings". Most used rows SHALL be labelled "<name>, <n> parkings" with ", Home" for Home.
- R3. EACH usual-level line SHALL show the level with its zone, five dots, an arrow and the word Up, Down or Same, and the label "Green Zone, B2, strength 4 of 5, trend up". A line with no trend SHALL show no arrow and no word.
- R4. A range with no records SHALL show "No parkings in the last 4 weeks." (or 8) and hide figures, chart and building list; the cards stay.
- R5. WHILE loading THE screen SHALL show "Loading trends"; on failure "Trends could not be loaded." and a "Try again" button, with no technical text.

Scenarios: SC-TREND-08a, SC-TREND-08b, SC-TREND-08c, SC-TREND-08d, SC-TREND-08e, SC-TREND-08f, SC-TREND-08g, SC-TREND-08h, SC-TREND-08i
Tests: T-TREND-021, T-TREND-022, T-TREND-023, T-TREND-024, T-TREND-025, T-TREND-026, T-TREND-027, T-TREND-028, T-TREND-029

### NF-UI-11: Look of the Trends tab   (Part 3)

- R1. EVERY button, radio, line and bar of the Trends tab SHALL have an accessibility label; radios and lines SHALL be at least 48 dp high.
- R2. AN 80-character building name, a single item and the largest text SHALL wrap and stay readable on 320 dp.
- R3. BARS and dots SHALL use only colours of the theme, in light and in dark mode.

Scenarios: SC-UI-11a, SC-UI-11b, SC-UI-11c
Tests: T-UI-020, T-UI-021, T-UI-022

### NF-UI-12: Bars and numbers of the Trends tab   (Part 3, added in the design check)

- R1. A BAR SHALL have a flat foot on the shared baseline and rounded top corners only, with the `radiusSmall` token.
- R2. EVERY count and figure of the Trends tab (the two figures, the bar counts, the building counts) SHALL use tabular digits, so a number keeps its width when the range changes.

Scenarios: SC-UI-12a, SC-UI-12b
Tests: T-UI-023, T-UI-024

### NF-UI-13: The week chart fits and the tab names are readable   (Part 3, added in review)

- R1. AT normal text size THE 8 bars SHALL fit a screen of 320 dp or wider without scrolling, each with its count, day and month.
- R2. WHEN large text makes the chart wider than the screen THE chart SHALL open at the newest week.
- R3. THE tab names SHALL use the `label` type, centred, with no empty icon space.
- R4. THE bar of a week with no parking SHALL use the `divider` colour, all other bars `accent`.

Scenarios: SC-UI-13a, SC-UI-13b, SC-UI-13c, SC-UI-13d
Tests: T-UI-025, T-UI-026, T-UI-027, T-UI-028

## Strength and trend

### F-SCORE-01: One pure scoring function   (Part 3)

- R1. THE constants DECAY 0.8, FORGET_BELOW 0.5, MAX_SCORE 5, TOP_LEVELS 3, TOP_BUILDINGS 5, TREND_DAYS 28, MEMORY_DAYS 180, RECORD_DAYS 60 and RANGE_DAYS [28, 56] SHALL be named once in `src/shared/constants.ts`.
- R2. applyVisit(scores, visit) SHALL multiply every score by DECAY, add 1 to the level just used (a level is a zone and a level text together), cap at MAX_SCORE and drop every score below FORGET_BELOW.
- R3. THE function SHALL not change its input.

Scenarios: SC-SCORE-01a, SC-SCORE-01b, SC-SCORE-01c, SC-SCORE-01d, SC-SCORE-01e
Tests: T-SCORE-001, T-SCORE-002, T-SCORE-003, T-SCORE-004, T-SCORE-005

### F-SCORE-02: Dots   (Part 3)

- R1. DOTS SHALL be the score rounded up, from 1 to 5, and rounding noise above a whole number SHALL not add a dot.

Scenarios: SC-SCORE-02a
Tests: T-SCORE-006

### F-SCORE-03: Order of levels   (Part 3)

- R1. LEVELS SHALL be ordered by score, then by most recent use.
- R2. VISITS SHALL be applied in the order date, then time added.

Scenarios: SC-SCORE-03a, SC-SCORE-03b
Tests: T-SCORE-007, T-SCORE-008

### F-SCORE-04: Trend   (Part 3)

- R1. THE trend SHALL compare the visits to the level in the last 28 days (today and the 27 days before) with the 28 days before those.
- R2. MORE visits SHALL be Up, fewer Down, equal Same. WHEN both are 0 THEN there SHALL be no trend.

Scenarios: SC-SCORE-04a, SC-SCORE-04b, SC-SCORE-04c
Tests: T-SCORE-009, T-SCORE-010, T-SCORE-011

### F-SCORE-05: Worked examples of strength and trend   (Part 3)

- R1. ONE level used five times SHALL score 3.36 with 4 dots and trend Up.
- R2. TWO alternating levels, four or more levels, a change of habit, a forgotten level, the same level in two zones and 3A against 3B SHALL give the results in the scenarios.
- R3. THE stored memory SHALL be the start, and the remaining records SHALL be applied to it without saving.

Scenarios: SC-SCORE-05a, SC-SCORE-05b, SC-SCORE-05c, SC-SCORE-05d, SC-SCORE-05e, SC-SCORE-05f, SC-SCORE-05g, SC-SCORE-05h
Tests: T-SCORE-012, T-SCORE-013, T-SCORE-014, T-SCORE-015, T-SCORE-016, T-SCORE-017, T-SCORE-018, T-SCORE-019

## Record expiry and memory

### F-EXP-01: Records expire after 60 days   (Part 3)

- R1. A parking record SHALL expire when its date is before today minus RECORD_DAYS, so a record on day 60 stays and one on day 61 goes.
- R2. "Today" SHALL come from the injected clock, also across a year end.

Scenarios: SC-EXP-01a, SC-EXP-01b
Tests: T-EXP-001, T-EXP-002

### F-EXP-02: The most recent parking is kept   (Part 3)

- R1. THE most recent parking (date, then time added) SHALL never expire, however old it is.

Scenarios: SC-EXP-02a
Tests: T-EXP-003

### F-EXP-03: Expiry is one transaction, oldest first   (Part 3)

- R1. WHEN a record expires THE system SHALL apply it to the stored memory of its building and delete it in the same transaction, oldest first (date, then time added).
- R2. ONE building SHALL be scored at a time: the scores handed to the scoring function SHALL be those of the record's building.
- R3. IF anything fails THEN the records, the memory and the photo files SHALL be unchanged.

Scenarios: SC-EXP-03a, SC-EXP-03b, SC-EXP-03c
Tests: T-EXP-004, T-EXP-005, T-EXP-006

### F-EXP-04: The same answer before and after   (Part 3)

- R1. A card SHALL show the same levels, dots and trends before and after its records expire.

Scenarios: SC-EXP-04a, SC-EXP-04b
Tests: T-EXP-007, T-EXP-019

### F-EXP-05: Editing or deleting corrects the card at once   (Part 3)

- R1. WHEN a saved parking is edited THE card SHALL change at once.
- R2. WHEN a saved parking is deleted THE card SHALL change at once, back to the memory alone.

Scenarios: SC-EXP-05a, SC-EXP-05b
Tests: T-EXP-008, T-EXP-009

### F-EXP-06: Memory is kept for 180 days   (Part 3)

- R1. THE memory of a building SHALL be deleted when its last visit was more than MEMORY_DAYS ago: the newest last date of its memory and the date of its newest saved record are both before today minus 180. Day 180 stays, day 181 goes, for the whole building.
- R2. WHEN a building is deleted THE system SHALL delete its memory.

Scenarios: SC-EXP-06a, SC-EXP-06b, SC-EXP-06c
Tests: T-EXP-010, T-EXP-011, T-EXP-020

### F-EXP-07: Photo files of expired records   (Part 3)

- R1. THE photo files of expired records SHALL be deleted after the database change, never before.
- R2. A FILE that is missing or cannot be removed SHALL not stop the clean-up.
- R3. THE photo rows of an expired record SHALL go with it and its file names SHALL be returned.

Scenarios: SC-EXP-07a, SC-EXP-07b, SC-EXP-07c
Tests: T-EXP-012, T-EXP-013, T-EXP-014

### F-EXP-08: Clean-up when the app opens   (Part 3)

- R1. THE parking list SHALL start the record clean-up once, after its first content is shown, and show the list again when records were removed. Nothing SHALL run in the background.

Scenarios: SC-EXP-08a
Tests: T-EXP-015

### F-EXP-09: The line about 60 days   (Part 3)

- R1. THE parking list SHALL end with the quiet line "Records are kept for 60 days." and the empty list SHALL not show it.

Scenarios: SC-EXP-09a, SC-EXP-09b
Tests: T-EXP-016, T-EXP-017

### F-EXP-10: The expiry service   (Part 3)

- R1. THE expiry service SHALL expire the records, then forget old memory, and report how many records expired and how many memory rows were forgotten. WHEN nothing is old THEN it SHALL change nothing.

Scenarios: SC-EXP-10a
Tests: T-EXP-018

## Chips on the form

### F-CHIP-01: Chips from the usual levels   (Part 3)

- R1. AFTER a building is chosen THE form SHALL show up to TOP_LEVELS chips, the building's top levels, for example "Green Zone, B2", under the caption "Usual here".
- R2. THE chips SHALL come from the same data as the card, including memory of expired records.
- R3. A BUILDING with no history SHALL show no caption and no chip.

Scenarios: SC-CHIP-01a, SC-CHIP-01b, SC-CHIP-01c, SC-CHIP-01d
Tests: T-CHIP-001, T-CHIP-002, T-CHIP-003, T-CHIP-004

### F-CHIP-02: A tap fills zone and level only   (Part 3)

- R1. A TAP on a chip SHALL fill the zone and the level and nothing else. The lot number SHALL never be filled, changed or suggested.
- R2. NOTHING SHALL be filled without a tap.
- R3. CHOOSING another building SHALL replace the chips and clear zone and level.
- R4. EVERY chip SHALL be a button with a label ("Use Green Zone, B2") and a target of at least 48 dp.

Scenarios: SC-CHIP-02a, SC-CHIP-02b, SC-CHIP-02c, SC-CHIP-02d
Tests: T-CHIP-005, T-CHIP-006, T-CHIP-007, T-CHIP-008

## Database

### F-DB-16: Migration 3 on a new database   (Part 3)

- R1. MIGRATION 3 SHALL be the SQL of SPEC.md 5.3, STRICT, and a new database SHALL end at user_version 3 with the table building_memory and its unique index.

Scenarios: SC-DB-16a
Tests: T-DB-040

### F-DB-17: Upgrade from version 2   (Part 3)

- R1. A DATABASE at user_version 2 with records and photos SHALL be upgraded to 3 and keep every record.
- R2. A FAILING migration 3 SHALL leave user_version 2, the records and no memory table.

Scenarios: SC-DB-17a, SC-DB-17b
Tests: T-DB-041, T-DB-042

### F-DB-18: The database enforces the memory rules   (Part 3)

- R1. THE database SHALL refuse a score below 0.5 or above 5, a bad date, an empty or too long level, a wrong type and an unknown building.
- R2. ONE building SHALL hold a level once per zone, a missing zone counting as one zone.
- R3. DELETING a zone or a building SHALL delete its memory rows.
- R4. A MEMORY row SHALL not name a zone of another building.

Scenarios: SC-DB-18a, SC-DB-18b, SC-DB-18c, SC-DB-18d
Tests: T-DB-043, T-DB-044, T-DB-045, T-DB-046

### F-DB-19: Rows are checked before use   (Part 3)

- R1. MEMORY rows and visit rows read for trends SHALL be validated before use: scores 0.5 to 5, dates, non-empty levels, Home as 0 or 1.

Scenarios: SC-DB-19a
Tests: T-DB-047

## Delete all my data

### F-DATA-04: Delete all my data removes the scores   (Part 3)

- R1. "DELETE all my data" SHALL remove the memory rows, the photo rows and the photo files together with records, zones and buildings, and no text of them SHALL be readable in the database files.

Scenarios: SC-DATA-04a, SC-DATA-04b
Tests: T-DATA-020, T-DATA-021

## Security

### NF-SEC-21: The trends reader cannot write   (Part 3)

- R1. THE trends reader SHALL use only the connection with PRAGMA query_only = ON, send only SELECT statements with bound values, and offer no write function.

Scenarios: SC-SEC-21a, SC-SEC-21b
Tests: T-SEC-050, T-SEC-051

### NF-SEC-22: Deleted text is gone from the files   (Part 3)

- R1. AFTER the clean-up THE text of expired records, their photo names and forgotten memory SHALL not be found in the database file or the -wal file (secure_delete ON and a truncating checkpoint).

Scenarios: SC-SEC-22a, SC-SEC-22b
Tests: T-SEC-052, T-SEC-053

### NF-SEC-23: No logging of details   (Part 3)

- R1. READING trends and the clean-up SHALL write nothing to the console.

Scenarios: SC-SEC-23a
Tests: T-SEC-054

### NF-SEC-24: No new permission and no new package   (Part 3)

- R1. PART 3 SHALL add no Android permission, no npm dependency and no chart library.

Scenarios: SC-SEC-24a
Tests: T-SEC-055

## Architecture

### NF-ARC-04: Borders of the trends module   (Part 3)

- R1. THE trends module SHALL import no other feature module and nothing from Expo, React Native or the screens (lint rule trends-stay-read-only and features-are-pure). Everything else SHALL reach trends only through its index.

Scenarios: SC-ARC-04a, SC-ARC-04b
Tests: T-ARC-010, T-ARC-013

### NF-ARC-05: One contract, two implementations   (Part 3)

- R1. THE trends reader contract and the expiry repository contract SHALL run on the SQLite and on the fake implementation.

Scenarios: SC-ARC-05a, SC-ARC-05b
Tests: T-ARC-011, T-ARC-012

## Continuous integration

### NF-CI-15: The Maestro flow covers the Trends tab   (Part 3)

- R1. THE flow SHALL open the Trends tab, see "4 weeks", tap "8 weeks", see "Where you usually park" and take a screenshot. Every text SHALL exist in src (T-CI-012).

Scenarios: SC-CI-15a
Tests: T-CI-030

## The two fixes at the start of Part 3

### F-FIX-01: The camera-open mark is cleared when the pending result cannot be read   (Part 3)

- R1. WHEN ImagePicker.getPendingResultAsync throws THE camera port SHALL clear the camera-open mark and report no photo.
- R2. A PHOTO chosen from the library afterwards SHALL not count as taken, so it is not saved to the gallery again.

Scenarios: SC-FIX-01a, SC-FIX-01b
Tests: T-FIX-001, T-FIX-002

### F-FIX-02: The photo folder name is written once   (Part 3)

- R1. THE name SHALL be PHOTO_FOLDER in `src/shared/photo-folder.js`, a CommonJS file with no imports (typed by `photo-folder.d.ts`), used by photoDirectory and by plugins/android-security.ts.
- R2. NEITHER of those files SHALL hold the literal name.
- R3. THE plugin SHALL load in a plain Node process, as `expo prebuild` and `expo export` load it, with no TypeScript transform for its imports.

Scenarios: SC-FIX-02a, SC-FIX-02b, SC-FIX-02c, SC-FIX-02d
Tests: T-FIX-003, T-FIX-004, T-FIX-005, T-FIX-006
