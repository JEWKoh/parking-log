# Part 4 tasks: store

Order inside each batch: feature file, failing tests (type `test`), code (`feat` or `fix`), then `refactor`. A commit reads `<type>(<scope>): <summary> [K-x.y.z]`. A test commit and the code it drives never share a commit. Branch `part-4-store`, commits stay local until the owner pushes. Between the spec commit and the end of batch 4.3 `npm run traceability` fails on purpose: the Part 4 requirements list tests that do not exist yet ("test T-STORE-nnn not found"); T-UI-029 to T-UI-031 exist after K-4.1.2.

## Batch 4.1: Spec documents and the start-of-Part fixes      Services touched: docs, shared components, screens

Covers: F-UI-14 and every Part 4 requirement (documents only)
Depends on: Part 3 (merged)

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-4.1.1 | docs | Sync of documents, PROGRESS.md audit wording, Part 1 files for F-UI-14, this Part's spec folder, SPEC 13 and index, DECISIONS D-45 to D-49 | all | - |
| K-4.1.2 | test | Failing tests: sheet and photo viewer padding with an inset of 48 | F-UI-14 | T-UI-029 to T-UI-031 |
| K-4.1.3 | fix | Sheet content padding and photo viewer padding use the insets | F-UI-14 | T-UI-029 to T-UI-031 |

## Batch 4.2: Android build and CI      Services touched: config, shared components, screens, scripts, workflows

Covers: F-STORE-01 to F-STORE-06, F-STORE-08, F-STORE-09, NF-STORE-16, NF-STORE-17
Depends on: Batch 4.1

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-4.2.1 | test | Failing tests: app config (predictive back, orientation, version code, target SDK), back handling, content width | F-STORE-01 to 05 | T-STORE-001 to 012 |
| K-4.2.2 | feat | app.json, app.config.ts, constants, screen container width, back handling checks | F-STORE-01 to 05 | T-STORE-001 to 012 |
| K-4.2.3 | test | Failing tests: package check script with good and bad samples | F-STORE-06 | T-STORE-013 to 017 |
| K-4.2.4 | feat | scripts/check-store-package.mjs | F-STORE-06 | T-STORE-013 to 017 |
| K-4.2.5 | test | Failing tests: store-check and store-release structure, secrets, permissions, ci.yml names | F-STORE-08, F-STORE-09, NF-STORE-16, NF-STORE-17 | T-STORE-021 to 027, 040 to 042 |
| K-4.2.6 | feat | store-check.yml and store-release.yml | F-STORE-08, F-STORE-09, NF-STORE-16, NF-STORE-17 | T-STORE-021 to 027, 040 to 042 |

## Batch 4.3: iOS, listing, policy and checklist      Services touched: config, docs, store, screens, workflows

Covers: F-STORE-07, F-STORE-10 to F-STORE-15
Depends on: Batch 4.2

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-4.3.1 | test | Failing tests: iOS config keys and manifest | F-STORE-07 | T-STORE-018 to 020 |
| K-4.3.2 | feat | iOS config in app.json and app.config.ts | F-STORE-07 | T-STORE-018 to 020 |
| K-4.3.3 | test | Failing tests: listing limits, answers, policy page, link, images, checklist, runbook | F-STORE-10 to 15 | T-STORE-028 to 039 |
| K-4.3.4 | feat | store/, docs/privacy, pages.yml, the policy line, icons script, STORE-CHECKLIST.md, docs/release-tests.md | F-STORE-10 to 15 | T-STORE-028 to 039 |

## Batch 4.4: Documents and review      Services touched: docs

Covers: none (no behaviour)
Depends on: Batch 4.3

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-4.4.1 | docs | README, SECURITY (MASVS-CODE-1 and PRIVACY-3), UIUX, PROGRESS | - | - |
| K-4.4.2 | docs | review.md (40 lines at most) after the review pass with three mutation checks | - | - |

## Batch 4.5: Review round 2      Services touched: docs, store texts, workflows, scripts

Covers: F-STORE-06, F-STORE-09, F-STORE-11, F-STORE-12, F-STORE-10
Depends on: Batch 4.4

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-4.5.1 | docs | Requirements, features, D-51, review.md, checklist and SPEC wording | all above | - |
| K-4.5.2 | test | Failing tests: scoped network claim, None known, backup note, maxSdkVersion rule, draft release, early version check, build number | all above | T-STORE-015, 024 to 026, 028 to 032 |
| K-4.5.3 | fix | Texts, store-release.yml and check-store-package.mjs | all above | T-STORE-015, 024 to 026, 028 to 032 |

## Batch 4.6: Review fixes      Services touched: docs, CI, scripts, store files

Covers: F-STORE-09, F-STORE-14, F-STORE-15
Depends on: Batch 4.5

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-4.6.1 | docs | Requirements, features, design, SPEC 13, D-45 and D-52, checklist and runbook | F-STORE-09, 14, 15 | - |
| K-4.6.2 | test | Failing tests: platform choice, signing of the app target only, feature graphic | F-STORE-09, F-STORE-14 | T-STORE-024, 043, 044, 045 |
| K-4.6.3 | fix | store-release.yml platform choice and scripts/set-ios-signing.mjs | F-STORE-09 | T-STORE-024, 043, 044 |
| K-4.6.4 | feat | Feature graphic from make-icons.mjs | F-STORE-14 | T-STORE-045 |
| K-4.6.5 | fix | The package check prints the measured size in the size rule line | F-STORE-06 | T-STORE-046 |
| K-4.6.6 | fix | Package size limit per file type: apk 112 MB, aab 76 MB (real sizes 92.9 and 63.1 MB) | F-STORE-06 | T-STORE-017, T-STORE-046 |
| K-4.6.7 | docs | review.md, PROGRESS.md, results of the first store-check and device-check runs | - | - |
