# Part 1 tasks: records

Order inside each batch: feature file, failing tests (type `test`), code (`feat` or `fix`), then `refactor`. A commit reads `<type>(<scope>): <summary> [K-x.y.z]`. A test commit and the code it drives never share a commit. One PR for the whole Part, branch `part-1-records`. A task lists the tests it makes pass (feat) or writes (test); a feat task may need tests of a lower level to be green first.

## Batch 1.1: Project set-up      Services touched: none (tooling)

Covers: none (no behaviour)
Depends on: none

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-1.1.1 | chore | Add FRAMEWORK.md unchanged | - | - |
| K-1.1.2 | chore | Extend .gitignore | - | - |
| K-1.1.3 | chore | Add pinned agent skills with licences | - | - |
| K-1.1.4 | chore | Scaffold Expo SDK 58 shell with expo-sqlite, Jest, ESLint | - | - |

## Batch 1.2: Spec documents and failing tests      Services touched: docs, tests

Covers: all Part 1 requirements (documents and tests only)
Depends on: Batch 1.1

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-1.2.1 | docs | UIUX.md from the design-system search | - | - |
| K-1.2.2 | docs | SPEC.md master spec | - | - |
| K-1.2.3 | docs | DECISIONS.md and PROGRESS.md | - | - |
| K-1.2.4 | docs | SECURITY.md | - | - |
| K-1.2.5 | docs | Steering pointer, requirements.md, design.md, tasks.md | all | all |
| K-1.2.6 | test | Gherkin feature files, one per area (features/*.feature) | F-BLD-01..05, F-ZONE-01..06, F-HOME-01..03, F-LEVEL-01..05, F-PARK-01..09, F-DATE-01..04, F-DATA-01, F-DB-01..08, NF-SEC-01..10, F-UI-01..02, NF-UI-03..06, NF-ARC-01..02, NF-CI-01..04 | T-BLD-001..016, T-ZONE-001..018, T-HOME-001..007, T-LEVEL-001..009, T-PARK-001..020, T-DATE-001..008, T-DATA-001..004, T-DB-001..011, T-SEC-001..023, T-UI-001..007, T-ARC-001..004, T-CI-001..004 |
| K-1.2.7 | test | Contract suites on node:sqlite and the fake; SQL safety | F-BLD-01..02, F-ZONE-02, F-ZONE-05, F-HOME-01, F-PARK-01, F-PARK-04..05, F-DB-01..07, NF-SEC-01..02, NF-ARC-02 | T-BLD-004, T-BLD-007, T-ZONE-006, T-ZONE-015, T-HOME-002..003, T-PARK-002, T-PARK-009, T-PARK-012, T-DB-001..010, T-SEC-001..004, T-ARC-003..004 |
| K-1.2.8 | test | Service and unit tests | F-BLD-01..05, F-ZONE-01..05, F-HOME-01..02, F-LEVEL-01..05, F-PARK-01..05, F-PARK-07, F-DATE-01..04, F-DATA-01, F-DB-08 | T-BLD-001..003, T-BLD-005..006, T-BLD-008..011, T-BLD-013..015, T-ZONE-001..005, T-ZONE-007..010, T-ZONE-012..014, T-HOME-001, T-HOME-004, T-LEVEL-001..002, T-LEVEL-004..005, T-LEVEL-007, T-LEVEL-009, T-PARK-001, T-PARK-003..005, T-PARK-007..008, T-PARK-010..011, T-PARK-015, T-DATE-001..005, T-DATE-008, T-DATA-001..002, T-DB-011 |
| K-1.2.9 | test | Screen and hook tests | F-BLD-04..05, F-ZONE-04, F-ZONE-06, F-HOME-03, F-LEVEL-01, F-LEVEL-03..04, F-PARK-03, F-PARK-06..09, F-DATE-04, F-DATA-01, NF-SEC-03..04, NF-SEC-10, F-UI-01..02, NF-UI-03, NF-UI-05..06 | T-BLD-012, T-BLD-016, T-ZONE-011, T-ZONE-016..018, T-HOME-005..007, T-LEVEL-003, T-LEVEL-006, T-LEVEL-008, T-PARK-006, T-PARK-013..014, T-PARK-016..020, T-DATE-006..007, T-DATA-003..004, T-SEC-005, T-SEC-007..008, T-SEC-022..023, T-UI-001..004, T-UI-006..007 |
| K-1.2.10 | test | Lint rule, config and script tests | NF-SEC-03, NF-SEC-05..09, NF-UI-04, NF-ARC-01, NF-CI-01..04 | T-SEC-006, T-SEC-009..021, T-UI-005, T-ARC-001..002, T-CI-001..004 |

## Batch 1.3: Storage, rules and configuration      Services touched: shared, buildings, parking, config

Covers: every non-screen requirement
Depends on: Batch 1.2

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-1.3.1 | feat | shared/db: interface, expo-sqlite adapter, two connections, PRAGMAs, quick_check, migration 1, row parsers | F-DB-01..08, NF-ARC-02 | T-DB-001..011, T-ARC-003..004 |
| K-1.3.2 | feat | buildings: rules, repository, fake, service | F-BLD-01..05, F-ZONE-01..05, F-HOME-01..02 | T-BLD-001..011, T-BLD-013..015, T-ZONE-001..010, T-ZONE-012..015, T-HOME-001..004 |
| K-1.3.3 | feat | parking: rules, level options, repository, fake, service, delete all | F-LEVEL-01..05, F-PARK-01..05, F-PARK-07, F-DATE-01..04, F-DATA-01, NF-SEC-01..02 | T-LEVEL-001..002, T-LEVEL-004..005, T-LEVEL-007, T-LEVEL-009, T-PARK-001..005, T-PARK-007..012, T-PARK-015, T-DATE-001..005, T-DATE-008, T-DATA-001..002, T-SEC-001..004 |
| K-1.3.4 | feat | Config plugin: permissions, backup rules, manifest hardening, iOS settings | NF-SEC-06..08 | T-SEC-013..019 |
| K-1.3.5 | feat | ESLint rules and repository check scripts | NF-SEC-03, NF-SEC-05, NF-SEC-09, NF-UI-04, NF-ARC-01, NF-CI-01..04 | T-SEC-006, T-SEC-009..012, T-SEC-020..021, T-UI-005, T-ARC-001..002, T-CI-001..004 |

## Batch 1.4: Screens      Services touched: app, shared

Covers: every screen requirement
Depends on: Batch 1.3

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-1.4.1 | feat | Theme from UIUX.md and common components | F-UI-01..02, NF-UI-03, NF-UI-05..06 | T-UI-001..004, T-UI-006..007 |
| K-1.4.2 | feat | Parking list, empty state, single Parking tab | F-PARK-07, F-UI-01, NF-UI-05 | T-PARK-015..017, T-UI-001, T-UI-006 |
| K-1.4.3 | feat | Add and edit form: level, lot, date, save, delete, unsaved changes | F-LEVEL-01, F-LEVEL-03..04, F-PARK-03, F-PARK-06..09, F-DATE-04, F-UI-01..02, NF-UI-03, NF-UI-05..06 | T-LEVEL-003, T-LEVEL-006, T-LEVEL-008, T-PARK-006, T-PARK-013..014, T-PARK-016..020, T-DATE-006..007, T-UI-001..004, T-UI-006..007 |
| K-1.4.4 | feat | Building and zone sheets, Home row | F-BLD-04..05, F-ZONE-04, F-ZONE-06, F-HOME-03 | T-BLD-012, T-BLD-016, T-ZONE-011, T-ZONE-016..018, T-HOME-005..007 |
| K-1.4.5 | feat | Delete all my data, link and route checks, plain errors, neutral cover | F-DATA-01, NF-SEC-03..04, NF-SEC-10 | T-DATA-003..004, T-SEC-005, T-SEC-007..008, T-SEC-022..023 |

## Batch 1.5: CI and wrap-up      Services touched: CI, docs

Covers: NF-CI-01 to 04
Depends on: Batch 1.4

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-1.5.1 | ci | ci.yml: check, test, build, audit, secret-scan, traceability, mobsfscan, CodeQL, dependency review | NF-CI-01..03 | T-CI-001..003 |
| K-1.5.2 | ci | device-check.yml and Maestro flow (not required) | - | - |
| K-1.5.3 | ci | Dependabot config | NF-CI-04 | T-CI-004 |
| K-1.5.4 | docs | README.md, PROGRESS.md, DECISIONS.md, SECURITY.md final lines | - | - |
| K-1.5.5 | docs | Review pass and review.md | - | - |

## Batch 1.6: Review fixes, build and permissions      Services touched: docs, tests, build, config, scripts, CI

Covers: NF-SEC-06, NF-SEC-11, NF-CI-05 to NF-CI-09
Depends on: Batch 1.5

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-1.6.1 | docs | Requirements, scenarios, design tables and SPEC.md lines for the Expo version match, permissions allow list and CI diagnostics | NF-SEC-06, NF-SEC-11, NF-CI-05..09 | - |
| K-1.6.2 | test | Failing tests: lock versus Expo range, blocked VIBRATE and WRITE_EXTERNAL_STORAGE, APK allow list and flags, CI file shape | NF-SEC-11, NF-CI-05..09 | T-SEC-024, T-CI-005..011 |
| K-1.6.3 | fix | Pin react-native-worklets 0.13.3, react-native-reanimated 4.7.1, react-native-gesture-handler 3.3.0 | NF-CI-05 | T-CI-005, T-CI-006 |
| K-1.6.4 | fix | Block VIBRATE and WRITE_EXTERNAL_STORAGE | NF-SEC-11 | T-SEC-024 |
| K-1.6.5 | fix | APK check as an allow list with flag and exported component checks | NF-CI-06, NF-CI-07 | T-CI-007..009 |
| K-1.6.6 | ci | Build job keeps the Gradle exit code and log; mobsfscan scans the generated project | NF-CI-08, NF-CI-09 | T-CI-010, T-CI-011 |

## Batch 1.7: Review fixes, damaged database      Services touched: docs, tests, shared/db, parking, app root

Covers: F-DATA-02, F-DB-10 to F-DB-12
Depends on: Batch 1.6

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-1.7.1 | docs | Requirements, scenarios, design tables, SPEC.md, UIUX.md section 5.1, README and SECURITY.md (the damaged-copy gap is removed) | F-DATA-02, F-DB-10..12 | - |
| K-1.7.2 | test | Failing tests: delete all removes the copy, an existing copy is kept, Start again, Try again deletes nothing | F-DATA-02, F-DB-10..12 | T-DATA-007..009, T-DB-016..023 |
| K-1.7.3 | fix | Opener file removal, keep an existing copy, startAgain, open-failed screen, delete all removes the copy | F-DATA-02, F-DB-10..12 | T-DATA-007..009, T-DB-016..023 |

## Batch 1.8: Review fixes, app switcher      Services touched: docs, tests, shared components, config plugin

Covers: NF-SEC-12, NF-SEC-13
Depends on: Batch 1.7

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-1.8.1 | docs | Requirements, scenarios, design tables, SPEC.md, SECURITY.md and D-28 | NF-SEC-12, NF-SEC-13 | - |
| K-1.8.2 | test | Failing tests: cover over an open sheet, MainActivity recents call and no FLAG_SECURE, empty taskAffinity | NF-SEC-12, NF-SEC-13 | T-SEC-025..027 |
| K-1.8.3 | fix | Shared inactive state for the sheet cover, MainActivity mod and taskAffinity in the config plugin | NF-SEC-12, NF-SEC-13 | T-SEC-025..027 |

## Batch 1.9: Review fixes, form and list details      Services touched: docs, tests, parking, screens

Covers: F-LEVEL-06 to F-LEVEL-08, F-PARK-11, F-PARK-12, F-UI-07 to F-UI-09
Depends on: Batch 1.8

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-1.9.1 | docs | Requirements, scenarios, design tables, SPEC.md and UIUX.md | F-LEVEL-06..08, F-PARK-11, F-PARK-12, F-UI-07..09 | - |
| K-1.9.2 | test | Failing tests: all messages at once, level headings, one-line A and B choice, "Level 3A" wording, capitals, home title, centred empty state | F-LEVEL-06..08, F-PARK-11, F-PARK-12, F-UI-07..09 | T-LEVEL-010..014, T-PARK-022..024, T-UI-008..011 |
| K-1.9.3 | fix | Problem list on AppError, quiet field errors with one announcement, group headings, level normalisation, one-line suffix choice, list wording, home header, centred empty state | F-LEVEL-06..08, F-PARK-11, F-PARK-12, F-UI-07..09 | T-LEVEL-010..014, T-PARK-022..024, T-UI-008..011 |

## Batch 1.10: Review fixes, device check      Services touched: docs, tests, CI, Maestro flow

Covers: NF-CI-10, NF-CI-11
Depends on: Batch 1.9

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-1.10.1 | docs | Requirements, scenarios, design tables, SPEC.md and D-29 | NF-CI-10, NF-CI-11 | - |
| K-1.10.2 | test | Failing tests: flow text and ids exist in src, clean launch, seven actions in order; device check triggers, screenshots and Gradle handling | NF-CI-10, NF-CI-11 | T-CI-012, T-CI-013 |
| K-1.10.3 | ci | device-check.yml runs on pull_request, keeps the Gradle exit code and log, uploads screenshots | NF-CI-11 | T-CI-013 |
| K-1.10.4 | fix | Rewrite .maestro/main-flow.yaml from the real screens | NF-CI-10 | T-CI-012 |

## Batch 1.11: Review wrap-up      Services touched: docs

Covers: none
Depends on: Batch 1.10

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-1.11.1 | docs | review.md, PROGRESS.md, README.md and SECURITY.md match the review fixes | - | - |

## Batch 1.12: Review fixes, Start again, sidecars, adapter tests      Services touched: docs, tests, shared db, screens, CI

Covers: F-DB-10, F-DB-11, NF-CI-08, NF-CI-11, NF-CI-12
Depends on: Batch 1.11

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-1.12.1 | docs | Requirements, scenarios, design tables and D-30 | F-DB-10, F-DB-11, NF-CI-08, NF-CI-11, NF-CI-12 | - |
| K-1.12.2 | test | Failing tests: Start again after a copy failure, adapter with mocked expo-sqlite, workflow tee and MainActivity grep | F-DB-10, F-DB-11, NF-CI-08, NF-CI-11, NF-CI-12 | T-DB-024..029, T-CI-014..016 |
| K-1.12.3 | fix | startAgain keeps E_DB_DAMAGED when the copy stays, adapter removes sidecars and partial copies | F-DB-10, F-DB-11 | T-DB-024..029 |
| K-1.12.4 | ci | tee for the Gradle log in both workflows, MainActivity grep in the build job | NF-CI-08, NF-CI-11, NF-CI-12 | T-CI-014..016 |

## Batch 1.13: App icon and device-check emulator tools      Services touched: docs, tests, build, icon, CI

Covers: F-ICON-01, NF-CI-10, NF-CI-11, NF-CI-13
Depends on: Batch 1.12

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-1.13.1 | docs | SPEC.md, UIUX.md, requirements, scenarios, design and D-31 for the tissue pack icon and the emulator tools step | F-ICON-01, NF-CI-13 | - |
| K-1.13.2 | test | Failing tests for the icon files, app.json, documents and the device-check step | F-ICON-01, NF-CI-13 | T-ICON-001..005, T-CI-017..018 |
| K-1.13.3 | build | Exact dev dependencies @resvg/resvg-js 2.6.2 and pngjs 7.0.0 for the icon script and its tests | F-ICON-01 | - |
| K-1.13.4 | feat | New generator script, six images, app.json, docs/app-icon.md and README | F-ICON-01 | T-ICON-001..005 |
| K-1.13.5 | ci | Device check updates the Android command-line tools before the emulator step | NF-CI-13 | T-CI-017..018 |
| K-1.13.6 | docs | review.md and PROGRESS.md | - | - |
| K-1.13.7 | test | Monochrome and splash paths in T-ICON-005, README wording, failing-step check in T-CI-017 | F-ICON-01, NF-CI-13 | T-ICON-005, T-CI-017 |
| K-1.13.8 | ci | The tools update step checked that sdkmanager is 19.0 or newer (wrong, removed in K-1.13.14) | NF-CI-13 | T-CI-017 |
| K-1.13.9 | docs | README wording, D-31, review fixes | - | - |
| K-1.13.10 | test | Warm-up render in parking-form.test.tsx so T-UI-002 stays inside 5 s on a loaded runner | - | T-UI-002 |
| K-1.13.11 | ci | The tools update step compared the sdkmanager version before and after (removed in K-1.13.14) | NF-CI-13 | T-CI-017 |
| K-1.13.12 | docs | Spec for the header colours (F-UI-10), no version comparison in the tools step (NF-CI-13), ICON README wording not tested | F-UI-10, NF-CI-13 | - |
| K-1.13.13 | test | Failing header colour tests, T-CI-017 without comparison, T-ICON-005 without README status wording, one PNG decode per file | F-UI-10, NF-CI-13, F-ICON-01 | T-UI-012..013, T-CI-017, T-ICON-005 |
| K-1.13.14 | fix | Header colours in tabs layout, jest testTimeout 20000, tools step without version comparison | F-UI-10, NF-CI-13 | T-UI-012..013, T-CI-017 |
| K-1.13.15 | docs | UIUX.md header colours, D-31, review.md, PROGRESS.md | - | - |
| K-1.13.16 | test | Flow name is plain text, level 3 is scrolled to in the level sheet | NF-CI-10 | T-CI-012 |
| K-1.13.17 | fix | Scroll to level 3 in the level sheet, plain flow name | NF-CI-10 | T-CI-012 |
| K-1.13.18 | docs | Device check run 52929904298, flow fix and what is unverified | - | - |
| K-1.13.19 | docs | Spec: flow asserts "Open air", centers "3", confirms delete with android:id/button1; workflow profile pixel_6 and MAESTRO_CLI_NO_ANALYTICS | NF-CI-10, NF-CI-11 | - |
| K-1.13.20 | test | Failing tests for the flow steps and the workflow profile, analytics variable and no retry | NF-CI-10, NF-CI-11 | T-CI-012, T-CI-019 |
| K-1.13.21 | fix | Flow and workflow changes | NF-CI-10, NF-CI-11 | T-CI-012, T-CI-019 |
| K-1.13.22 | docs | README, D-29, SECURITY.md, review.md and PROGRESS.md say what is verified and what is not | - | - |
| K-1.13.23 | docs | Spec: wait for boot and hide system error dialogs before Maestro (run 52934755346, Pixel Launcher ANR) | NF-CI-11 | - |
| K-1.13.24 | test | Failing test for the boot wait and hidden error dialogs | NF-CI-11 | T-CI-020 |
| K-1.13.25 | fix | Emulator script waits for boot, hides error dialogs, sends home; emulator options | NF-CI-11 | T-CI-020 |
| K-1.13.26 | docs | review.md and PROGRESS.md for run 52934755346 | - | - |
| K-1.13.27 | docs | Spec: Nexus 4 profile, scripts/device-check.sh with logcat, 90 s first wait in the flow (run 52934755346) | NF-CI-10, NF-CI-11 | - |
| K-1.13.28 | test | Failing tests for the script, the profile, the long first wait and the script run with stand-in commands | NF-CI-10, NF-CI-11 | T-CI-012, T-CI-013, T-CI-019..024 |
| K-1.13.29 | fix | Flow wait, scripts/device-check.sh, workflow profile and script step | NF-CI-10, NF-CI-11 | T-CI-012, T-CI-013, T-CI-019..024 |
| K-1.13.30 | docs | README, DECISIONS.md, PROGRESS.md, SECURITY.md and review.md say what is verified and what is not | - | - |
| K-1.13.31 | docs | README, DECISIONS.md, PROGRESS.md, SECURITY.md, review.md and flow header record device check run 52939199510 | - | - |

## Batch 1.14: Dependabot groups and device check wait (PR #9 and PR #10)      Services touched: docs, tests, CI

Covers: NF-CI-04, NF-CI-11
Depends on: Batch 1.13
Status: done. Both pull requests were merged before Part 2 was merged (PR #9 `43c7338`, PR #10 `c5f0ace`).

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-1.14.1 | docs | PR #9 (`3900a8d`): NF-CI-04 R2 to R4: one Dependabot group each, Expo-managed versions ignored, every codeql-action step on one commit | NF-CI-04 | - |
| K-1.14.2 | test | PR #9 (`93b87e8`): T-CI-004 checks groups, ignore rules and the same CodeQL commit | NF-CI-04 | T-CI-004 |
| K-1.14.3 | chore | PR #9 (`33b8cfb`): `.github/dependabot.yml` with groups and ignore rules, codeql-action init and analyze on `536ab0c` (v4.39.7) | NF-CI-04 | T-CI-004 |
| K-1.14.4 | docs | PR #10 (`814cfcc`): NF-CI-11 R9, the script clears the app and waits 5 seconds before each flow run | NF-CI-11 | - |
| K-1.14.5 | test | PR #10 (`f36b783`): T-CI-022 and T-CI-024 check `pm clear` and the 5 s wait | NF-CI-11 | T-CI-022, T-CI-024 |
| K-1.14.6 | fix | PR #10 (`11b14ba`): `scripts/device-check.sh` clears the app and waits 5 s before each flow run | NF-CI-11 | T-CI-022, T-CI-024 |

## Batch 1.15: Design check fixes on Part 1 screens (recorded in Part 3, batch 3.6)      Services touched: screens, shared components, tests

Covers: F-BLD-06, NF-UI-04
Depends on: Batch 1.14
Status: done. The design check of Part 3 (K-3.6.9 to K-3.6.14) found these two on Part 1 screens. UIUX.md already gives the building sheet states (skeleton rows, plain message with retry), so no UI rule changed.

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-1.15.1 | docs | F-BLD-06 and NF-UI-04 R2 with scenarios, design rows and SPEC index (K-3.6.9) | F-BLD-06, NF-UI-04 | - |
| K-1.15.2 | test | Failing tests: building sheet loading and error, no literal font size (K-3.6.11) | F-BLD-06, NF-UI-04 | T-BLD-017, T-BLD-018, T-UI-014 |
| K-1.15.3 | fix | Building sheet shows placeholder rows and a retry message; the text field takes its size from the `body` type role (K-3.6.13, K-3.6.14) | F-BLD-06, NF-UI-04 | T-BLD-017, T-BLD-018, T-UI-014 |

## Batch 1.16: Zone delete asks first (recorded in Part 3, batch 3.8)      Services touched: screens, tests

Covers: F-ZONE-04
Depends on: Batch 1.15

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-1.16.1 | docs | F-ZONE-04 R3 with scenario, design row, UIUX section 5 and SPEC | F-ZONE-04 | - |
| K-1.16.2 | test | Failing test: the dialog, Cancel and Delete; T-ZONE-011 confirms the dialog first | F-ZONE-04 | T-ZONE-019, T-ZONE-011 |
| K-1.16.3 | fix | Zone sheet uses `confirmAction` like the building sheet; the loading rows of the building sheet are one accessible element | F-ZONE-04, F-BLD-06 | T-ZONE-019, T-BLD-017 |

## Batch 1.17: Sheets keep clear of the bottom inset (recorded in Part 4, batch 4.1)      Services touched: shared components, screens, tests

Covers: F-UI-14
Depends on: Batch 1.16

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-4.1.1 | docs | F-UI-14 with scenarios, design rows, UIUX section 4 and SPEC (one docs commit with the Part 4 documents) | F-UI-14 | - |
| K-4.1.2 | test | Failing tests: Sheet and photo viewer padding with an inset of 48, and no inset | F-UI-14 | T-UI-029, T-UI-030, T-UI-031 |
| K-4.1.3 | fix | Sheet adds the bottom inset to the content padding; the photo viewer pads by the insets | F-UI-14 | T-UI-029, T-UI-030, T-UI-031 |

## Batch 1.18: Security alerts of development packages (after Part 6)      Services touched: docs, tests, package files, CI

Covers: NF-SEC-09, NF-CI-04
Depends on: Batch 1.17

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-1.18.1 | docs | NF-SEC-09 R2, NF-CI-04 R5, D-60, SPEC, SECURITY, PROGRESS | NF-SEC-09, NF-CI-04 | - |
| K-1.18.2 | test | T-SEC-020 reads overrides at any depth and compares them with the lockfile; T-CI-004 checks the security groups | NF-SEC-09, NF-CI-04 | T-SEC-020, T-CI-004 |
| K-1.18.3 | fix | Overrides for minimatch, glob and parse5 in `package.json` and the lockfile; security groups in `.github/dependabot.yml` | NF-SEC-09, NF-CI-04 | T-SEC-020, T-CI-004 |
