# Part 2 tasks: photos

Order inside each batch: feature file, failing tests (type `test`), code (`feat` or `fix`), then `refactor`. A commit reads `<type>(<scope>): <summary> [K-x.y.z]`. A test commit and the code it drives never share a commit. One PR for the whole Part, branch `part-2-photos`. A task lists the tests it makes pass (feat) or writes (test). Between the spec commit and the last test commit of batch 2.2 `npm run traceability` fails on purpose (requirements without tests); it passes again at the end of batch 2.2.

## Batch 2.1: Spec documents      Services touched: docs, tooling

Covers: none (no behaviour)
Depends on: Part 1 (merged), K-2.0.1 (SPEC.md 6.1 permissions)

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-2.0.1 | docs | SPEC.md 6.1 and SECURITY.md: Part 2 permissions are CAMERA and WRITE_EXTERNAL_STORAGE up to SDK 32 | NF-SEC-16 | - |
| K-2.1.1 | chore | scripts/check-traceability.mjs reads every folder in .kiro/specs | - | T-CI-002 |
| K-2.1.2 | docs | UIUX.md: UI design search for Part 2 and the photo slot, viewer, note and list states (section 5.2) | - | - |
| K-2.1.3 | docs | SPEC.md constants PHOTO_MAX_SIDE and PHOTO_QUALITY, batches of Part 2 and the Part 2 index; DECISIONS.md D-33 and D-34 | - | - |
| K-2.1.4 | docs | requirements.md, design.md and tasks.md of Part 2 | all | all |

## Batch 2.2: Feature files and failing tests      Services touched: tests

Covers: all Part 2 requirements (scenarios and tests only; the tests fail because the code does not exist yet)
Depends on: Batch 2.1

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-2.2.1 | test | Gherkin feature files, one per area (features/*.feature) | all | - |
| K-2.2.2 | test | Photo rules, photo store and photo repository contract suites, migration 2 tests, test doubles | F-PHOTO-02, F-PHOTO-08, F-PHOTO-09, F-PHOTO-11, F-PHOTO-12, F-PHOTO-14, F-PHOTO-15, NF-SEC-14, NF-SEC-19, F-DB-13..15 | T-PHOTO-001..016, T-SEC-028..031, T-DB-030..034 |
| K-2.2.3 | test | Photo service, photo-aware parking service, clean-up and delete all tests | F-PHOTO-02..13, F-PHOTO-16, NF-SEC-14..15, F-DATA-03 | T-PHOTO-020..031, T-PHOTO-040..050, T-PHOTO-060..067, T-SEC-032..033, T-DATA-010..011 |
| K-2.2.4 | test | Expo adapter tests, lint rule tests, permission config tests, APK script test, Expo version test | F-PHOTO-03..06, F-PHOTO-13, NF-SEC-16..18, NF-ARC-03, NF-CI-14 | T-PHOTO-070..075, T-SEC-034..036, T-SEC-038..041, T-ARC-005, T-CI-025..026 |
| K-2.2.5 | test | Screen tests: slots, limits, permission, messages, viewer, cover, list, clean-up on open | F-PHOTO-01..13, F-PHOTO-16, NF-SEC-20 | T-PHOTO-080..096, T-SEC-042 |

## Batch 2.3: Storage, rules and configuration      Services touched: shared, photos, parking, config

Covers: every non-screen requirement
Depends on: Batch 2.2

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-2.3.1 | build | Exact dependencies expo-image-picker, expo-media-library, expo-image-manipulator, expo-file-system with `npx expo install`; lock file | NF-CI-14 | T-CI-026 |
| K-2.3.2 | feat | Constants, error codes E_IMAGE and E_PHOTO_LIMIT, migration 2 | F-DB-13..15 | T-DB-030..033 |
| K-2.3.3 | feat | Photo rules, row parser, file store and fake store | F-PHOTO-02, F-PHOTO-08, F-PHOTO-11, F-PHOTO-14, NF-SEC-14, NF-SEC-19 | T-PHOTO-001..008, T-SEC-028..031, T-DB-034 |
| K-2.3.4 | feat | Photo repositories (SQLite and fake) and the photo-aware parking repository | F-PHOTO-10..12, F-PHOTO-15 | T-PHOTO-009..016 |
| K-2.3.5 | feat | Photo service and the parking service photo changes, clean-up | F-PHOTO-02..13, F-PHOTO-16, NF-SEC-14..15 | T-PHOTO-020..031, T-PHOTO-040..050, T-PHOTO-060..067, T-SEC-032..033 |
| K-2.3.6 | feat | Expo adapters, wiring in open-app-services, delete all my data with photos | F-PHOTO-03..06, F-PHOTO-13, F-DATA-03, NF-SEC-17, NF-ARC-03 | T-PHOTO-070..075, T-SEC-038, T-DATA-010..011 |
| K-2.3.7 | feat | app.config.ts permissions and plugins, lint rule for the media library | NF-SEC-16, NF-SEC-18, NF-ARC-03 | T-SEC-034..036, T-SEC-039..041, T-ARC-005 |
| K-2.3.8 | test | Part 1 tests updated for migration 2, delete all, permissions and helpers (listed in requirements.md) | - | T-DB-001, T-DATA-001..009, T-SEC-012..013, T-SEC-024, T-CI-007 |

## Batch 2.4: Screens      Services touched: screens, shared theme

Covers: every screen requirement
Depends on: Batch 2.3

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-2.4.1 | feat | Theme tokens, photo section with slots, draft hook, messages, removal confirmation | F-PHOTO-01..07, F-PHOTO-09 | T-PHOTO-080..087, T-PHOTO-090..092 |
| K-2.4.2 | feat | Photo viewer with its own cover, thumbnails and count in the list | F-PHOTO-16, F-PHOTO-09, NF-SEC-20 | T-PHOTO-093..095, T-SEC-042 |
| K-2.4.3 | feat | Pending result on open, clean-up after the first list, save with photo changes | F-PHOTO-10, F-PHOTO-12, F-PHOTO-13 | T-PHOTO-088..089, T-PHOTO-096 |
| K-2.4.4 | refactor | Tidy after the tests pass | - | - |

## Batch 2.5: CI and wrap-up      Services touched: CI, docs

Covers: NF-SEC-16, NF-CI-14
Depends on: Batch 2.4

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-2.5.1 | feat | scripts/check-apk-permissions.mjs allow list for CAMERA and WRITE_EXTERNAL_STORAGE up to SDK 32 | NF-SEC-16 | T-CI-025 |
| K-2.5.2 | ci | Workflows keep working with the new packages (prebuild, APK check, device check flow still starts) | NF-CI-14 | T-CI-026 |
| K-2.5.3 | docs | SECURITY.md, README, PROGRESS.md and review.md | - | - |

## Batch 2.6: Review pass      Services touched: tests, screens, docs

Covers: F-PHOTO-01, F-PHOTO-02
Depends on: Batch 2.5
Status: done (in PR #11)

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-2.6.1 | test | T-PHOTO-080 expects the visible words Take photo and Choose photo (`d0f6fd5`) | F-PHOTO-01 | T-PHOTO-080 |
| K-2.6.2 | fix | The empty place buttons read Take photo and Choose photo (`30d1cee`) | F-PHOTO-01 | T-PHOTO-080 |
| K-2.6.3 | test | The parking service checks the three-photo limit by itself, with a repository that accepts any rows (`58fdb2a`) | F-PHOTO-02 | T-PHOTO-042 |
| K-2.6.4 | test | The adapter test mocks the installed Expo packages without the virtual flag (`89604a4`) | - | - |
| K-2.6.5 | docs | Review result and progress (`0d42d49`) | - | - |

## Batch 2.7: Clean-up and the pending result      Services touched: tests, photos, docs

Covers: F-PHOTO-07, F-PHOTO-12
Depends on: Batch 2.6
Status: done (in PR #11)

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-2.7.1 | test | Clean-up keeps a pending camera result, spares this session's new files and survives one failed removal (`bf7b7ce`) | F-PHOTO-07, F-PHOTO-12 | T-PHOTO-064, T-PHOTO-065 |
| K-2.7.2 | fix | Clean-up reads the pending result before the cache wipe; the sweep spares this session's files and one failed removal no longer stops it (`120a964`, D-37) | F-PHOTO-07, F-PHOTO-12 | T-PHOTO-063..065 |

## Batch 2.8: Fixes after review      Services touched: docs, tests, photos, screens, config

Covers: F-PHOTO-01, F-PHOTO-13, NF-SEC-07
Depends on: Batch 2.7
Status: done (PR #11, D-38)

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-2.8.1 | docs | Spec for one pair of photo buttons, photos in the device transfer and picker photos not saved again (`0f72c9d`) | F-PHOTO-01, F-PHOTO-13, NF-SEC-07 | - |
| K-2.8.2 | test | Tests follow that spec (`253acd8`) | F-PHOTO-01, F-PHOTO-13, NF-SEC-07 | T-PHOTO-031, T-PHOTO-071, T-PHOTO-080, T-PHOTO-081, T-PHOTO-087, T-SEC-016 |
| K-2.8.3 | fix | One pair of photo buttons, photos in the device-transfer rules, camera-open mark so a recovered picker photo is not saved again (`e6dc169`) | F-PHOTO-01, F-PHOTO-13, NF-SEC-07 | T-PHOTO-031, T-PHOTO-071, T-PHOTO-080, T-PHOTO-081, T-PHOTO-087, T-SEC-016 |
