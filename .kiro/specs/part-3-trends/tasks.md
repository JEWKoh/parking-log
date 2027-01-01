# Part 3 tasks: trends

Order inside each batch: feature file, failing tests (type `test`), code (`feat` or `fix`), then `refactor`. A commit reads `<type>(<scope>): <summary> [K-x.y.z]`. A test commit and the code it drives never share a commit. One PR for the whole Part, branch `part-3-trends`. A task lists the tests it makes pass (feat, fix) or writes (test). Between the spec commit and the last test commit of batch 3.2 `npm run traceability` fails on purpose (requirements without tests); it passes again at the end of batch 3.2, because the failing tests count as present.

## Batch 3.1: Spec documents      Services touched: docs

Covers: none (no behaviour)
Depends on: Part 2 (merged)

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-3.1.1 | docs | SPEC.md: Part 3 batches, retention rules, the two start-of-Part-3 fixes, Part 3 index | all | - |
| K-3.1.2 | docs | DECISIONS.md D-39 to D-43 | - | - |
| K-3.1.3 | docs | UIUX.md section 9 (Trends tab, chips, list line, every state); skill C could not be run | NF-UI-11 | - |
| K-3.1.4 | docs | requirements.md, design.md and tasks.md of Part 3 | all | all |

## Batch 3.2: Feature files and failing tests      Services touched: tests

Covers: all Part 3 requirements (scenarios and tests only; the tests fail because the code does not exist yet)
Depends on: Batch 3.1

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-3.2.1 | test | Gherkin feature files, one per area (features/*.feature) | all | - |
| K-3.2.2 | test | Failing tests for the two start-of-Part-3 fixes (camera-open mark, one folder name) | F-FIX-01, F-FIX-02 | T-FIX-001..005 |
| K-3.2.3 | test | Scoring, trend, range, bars and building ranking unit tests | F-SCORE-01..05, F-TREND-02..05 | T-SCORE-001..019, T-TREND-003..006, 008..014 |
| K-3.2.4 | test | Migration 3 tests and row checks | F-DB-16..19 | T-DB-040..047 |
| K-3.2.5 | test | Trends reader and expiry repository contract suites, harness, test app helper | F-TREND-07, F-EXP-01..04, F-EXP-06..07, NF-ARC-05 | T-TREND-019, 020, T-EXP-001, 003, 004, 005, 010, 014, 019, T-ARC-011, 012 |
| K-3.2.6 | test | Trends service, expiry service and delete-all-memory tests | F-TREND-03, F-TREND-06, F-EXP-01, F-EXP-03..07, F-EXP-10, F-CHIP-01, F-DATA-04 | T-TREND-007, 015..018, T-EXP-002, 006..009, 011..013, 018, T-CHIP-001, 002, 004, T-DATA-020, 021 |
| K-3.2.7 | test | Security, lint, config and Maestro flow tests | NF-SEC-21..24, NF-ARC-04, NF-CI-15 | T-SEC-050..055, T-ARC-010, 013, T-CI-030 |
| K-3.2.8 | test | Screen tests: tabs, Trends screen, chips, list line and clean-up on open | F-TREND-01, F-TREND-08, NF-UI-11, F-CHIP-01..02, F-EXP-08..09 | T-TREND-001, 002, 021..029, T-UI-020..022, T-CHIP-003, 005..008, T-EXP-015..017 |

## Batch 3.3: Storage, rules, services and the two fixes      Services touched: shared, photos, trends, parking, config

Covers: every non-screen requirement
Depends on: Batch 3.2

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-3.3.1 | fix | Clear the camera-open mark when getPendingResultAsync throws | F-FIX-01 | T-FIX-001, 002 |
| K-3.3.2 | fix | One photo folder name (`src/shared/photo-folder.ts`, moved to `.js` in K-3.7.3) for the adapter and the plugin | F-FIX-02 | T-FIX-003..005 |
| K-3.3.3 | feat | Constants, `formatShortDate`, migration 3, fake data memory | F-TREND-02, F-DB-16..18 | T-DB-040..046, T-TREND-011 |
| K-3.3.4 | feat | Trends rules: scoring, dots, order, trend, ranges, bars, rankings | F-SCORE-01..05, F-TREND-02..05 | T-SCORE-001..019, T-TREND-003..006, 008..014 |
| K-3.3.5 | feat | Trends rows, readers (SQLite and fake), service, lint rule `trends-stay-read-only` | F-DB-19, F-TREND-06..07, F-CHIP-01, NF-ARC-04, NF-SEC-21 | T-DB-047, T-TREND-007, 015..020, T-CHIP-001, 002, T-ARC-010, 011, 013, T-SEC-050, 051 |
| K-3.3.6 | feat | Expiry repository (SQLite and fake), expiry service, delete all with memory | F-EXP-01..07, F-EXP-10, F-DATA-04, NF-SEC-22, NF-ARC-05 | T-EXP-001..014, 018, 019, T-CHIP-004, T-DATA-020, 021, T-SEC-052, 053, T-ARC-012 |
| K-3.3.7 | feat | Wiring in `open-app-services` and `AppServices` | all services | - |
| K-3.3.8 | test | Part 1 and Part 2 tests and helpers updated for migration 3 and `AppServices` (listed in requirements.md) | - | T-DB-001..003, T-DB-030..032, helpers |

## Batch 3.4: Screens      Services touched: screens, shared theme, shared components

Covers: every screen requirement
Depends on: Batch 3.3

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-3.4.1 | feat | Theme tokens, Trends tab route, layout with two tabs, hooks | F-TREND-01 | T-TREND-001, 002 |
| K-3.4.2 | feat | Trends screen: switch, figures, bars, most used buildings, usual levels, empty, loading, error | F-TREND-08, NF-UI-11 | T-TREND-021..029, T-UI-020..022 |
| K-3.4.3 | feat | Chips on the form | F-CHIP-01..02 | T-CHIP-003, 005..008 |
| K-3.4.4 | feat | Clean-up on open and the line at the end of the list | F-EXP-08, F-EXP-09 | T-EXP-015..017 |
| K-3.4.5 | test | T-UI-006 and NF-UI-05 follow the two-tab shell | NF-UI-05 | T-UI-006 |
| K-3.4.6 | refactor | Tidy after the tests pass | - | - |

## Batch 3.5: CI, documents and review      Services touched: CI, docs

Covers: NF-CI-15
Depends on: Batch 3.4

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-3.5.1 | ci | `.maestro/main-flow.yaml` Trends steps (camera steps stay manual) | NF-CI-15 | T-CI-030, T-CI-012 |
| K-3.5.2 | docs | SECURITY.md, README, PROGRESS.md | - | - |
| K-3.5.3 | fix | Interface pass with the skills animate-expo and break-ui | NF-UI-11 | T-UI-020..022 |
| K-3.5.4 | docs | Review pass (review.md), mutation checks and fixes | - | - |

## Batch 3.6: Design check and document corrections      Services touched: docs

Covers: NF-UI-12 and, on Part 1 screens, F-BLD-06 and NF-UI-04 R2 (design check fixes; the Part 1 side is batch 1.15)
Depends on: Batch 3.5
Status: done. K-3.6.1 to K-3.6.8 are documents. K-3.6.9 to K-3.6.16 are the design check: fixed F1, F2, F4, F5; listed F3, F6, F7, F8 (see review.md, Design check). F3 and F6 are fixed in batch 3.8.

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-3.6.1 | docs | SPEC.md: Hallmark as skill E in 8.2, the CodeQL one-commit rule in the CI rules | - | - |
| K-3.6.2 | docs | Part 1: NF-SEC-07 R1 names the device transfer, batch 1.14 for PR #9 and PR #10 | - | - |
| K-3.6.3 | docs | Part 2: camera mark and picker photos in design.md and photo.feature, the word place instead of slot | - | - |
| K-3.6.4 | docs | Part 2: batches 2.6, 2.7 and 2.8 | - | - |
| K-3.6.5 | docs | docs/app-icon.md and D-31 list only what applies | - | - |
| K-3.6.6 | docs | UIUX.md section 1 says what was used from the Hallmark checklist | - | - |
| K-3.6.7 | docs | D-44 Hallmark is a read-only checklist | - | - |
| K-3.6.8 | docs | Final read of Parts 1 to 3 against SPEC.md, code and tests | - | - |
| K-3.6.9 | docs | Rules first: NF-UI-12 (F1 bar foot, F2 tabular digits) in requirements, trend.feature, design.md, UIUX 9.1 and SPEC 15.3; F-BLD-06 (F4) and NF-UI-04 R2 (F5) in Part 1 requirements, features, design.md and SPEC | NF-UI-12, F-BLD-06, NF-UI-04 | - |
| K-3.6.10 | test | Failing tests: bar corners and tabular digits | NF-UI-12 | T-UI-023, T-UI-024 |
| K-3.6.11 | test | Failing tests: building sheet loading and error (Part 1 screen), no literal font size | F-BLD-06, NF-UI-04 | T-BLD-017, T-BLD-018, T-UI-014 |
| K-3.6.12 | fix | F1 and F2: top-only bar corners, `tabular` prop on `AppText` used for figures, bar counts and building counts | NF-UI-12 | T-UI-023, T-UI-024 |
| K-3.6.13 | fix | F4: building sheet shows placeholder rows while loading and "Could not load your buildings." with "Try again" on error (Part 1 screen) | F-BLD-06 | T-BLD-017, T-BLD-018 |
| K-3.6.14 | fix | F5: text field size from `type.body.fontSize` (Part 1 component) | NF-UI-04 | T-UI-014 |
| K-3.6.15 | docs | review.md Design check table and the PR text; F3, F6, F7, F8 listed, not built | - | - |
| K-3.6.16 | docs | Final read of Part 3 requirements, design, tasks and feature file against SPEC.md and code | - | - |

## Batch 3.7: Config plugin loads under Expo      Services touched: shared, config plugin, tests, docs

Covers: F-FIX-02 R3 (CI on PR #12 failed: `expo export` and `expo prebuild` could not resolve `../src/shared/photo-folder` from the plugin, because Expo loads plugins as plain Node and does not read `.ts` imports)
Depends on: Batch 3.6

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-3.7.1 | docs | Rules first: `photo-folder` is a CommonJS `.js` file with a `.d.ts`; F-FIX-02 R3, SC-FIX-02d, D-42, SPEC 5, design.md | F-FIX-02 | - |
| K-3.7.2 | test | Failing test: the plugin loads in a plain Node child process | F-FIX-02 | T-FIX-006 |
| K-3.7.3 | fix | Move `PHOTO_FOLDER` to `src/shared/photo-folder.js` with `photo-folder.d.ts` | F-FIX-02 | T-FIX-005, T-FIX-006 |

## Batch 3.8: Review fixes      Services touched: parking, screens, theme, tests, docs

Covers: F-EXP-06 R1, NF-UI-13 and, on a Part 1 screen, F-ZONE-04 R3 (batch 1.16)
Depends on: Batch 3.7

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-3.8.1 | docs | Rules first: SPEC 5.3, 10.2, 10.3, 10.4, UIUX sections 5 and 9, SECURITY, requirements, design and feature files | F-EXP-06, NF-UI-13, F-ZONE-04 | - |
| K-3.8.2 | test | Failing tests; T-EXP-010 expected the memory of a building visited 2 days ago to go, corrected | F-EXP-06, NF-UI-13, F-ZONE-04 | T-EXP-010, T-EXP-020, T-UI-025..028, T-ZONE-019 |
| K-3.8.3 | fix | A saved record counts as a visit when old memory is forgotten (SQLite and fake) | F-EXP-06 | T-EXP-010, T-EXP-020 |
| K-3.8.4 | fix | 8 bars fit, the chart opens at the newest week, muted empty weeks, aligned dots, centred tab names | NF-UI-13 | T-UI-025..028 |
| K-3.8.5 | fix | Zone delete asks first (K-1.16.3) | F-ZONE-04 | T-ZONE-019 |
| K-3.8.6 | docs | review.md, PROGRESS.md | - | - |
