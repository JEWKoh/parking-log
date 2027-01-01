# Part 6 tasks

## Batch 6.1: User journeys and end-to-end tests      Services touched: docs, tests, scripts, CI

Covers: F-JNY-01 to 08, NF-DEV-01 to 08, NF-CI-19, NF-CI-20
Depends on: Part 5

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-6.1.1 | docs | Journeys in UIUX.md, this folder, SPEC, D-57 and D-58 | all | - |
| K-6.1.2 | test | The flows, the replay helper and failing tests for the scripts and the workflow | all | T-JNY-001 to 008, T-DEV-001 to 008, T-CI-035 to 040 |
| K-6.1.3 | feat | `scripts/device-journeys.sh`, `scripts/make-device-data.mjs`, flows in the traceability check | NF-CI-20 | T-CI-035, T-CI-038, T-CI-039 |
| K-6.1.4 | ci | The second emulator step | NF-CI-20 | T-CI-040 |
| K-6.1.5 | fix | What the emulator run shows: folder names for the upload, the back button on Android 13 to 15 (D-59), and a landscape flow that ran in portrait | F-STORE-01, F-JNY-05 | T-STORE-001, T-JNY-005, T-CI-038 |
| K-6.1.6 | docs | Results: release-tests, LIFECYCLE, README, TESTING, PROGRESS, review | - | - |
