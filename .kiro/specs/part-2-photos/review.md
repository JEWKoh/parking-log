# Review of the Part 2 branch

Checked against the Part 2 requirements, design and SPEC.md 5.2 and 6.1, tests first.

## Facts
- npm test: 342 tests in 34 suites pass. Traceability: 120 requirements, 289 scenarios, 293 tests. Lint and typecheck pass.
- The photo store suite runs on the file store (stand-in file system) and the fake; the photo repository suite runs on node:sqlite and the fake.
- Migration 2 is the SQL of SPEC.md 5.2. A database at user_version 1 with records is upgraded and keeps them (T-DB-031); a failing migration 2 keeps version 1 (T-DB-032).

## Findings
1. Test fixes in their own commits, no assertion changed (D-36): T-DB-034 dynamic import, adapter test mock factories, T-PHOTO-060, T-PHOTO-066 and T-PHOTO-096 dates outside the Part 1 date window.
2. Part 1 tests changed with the code (K-2.3.8): user_version 2 and the photo table (T-DB-001..003), deleteAllData with the photo store (T-DATA-001..009 and the SQL safety test), CAMERA and WRITE_EXTERNAL_STORAGE allowed (T-SEC-024, T-CI-007), the test helper wires the photo service.
3. The parking service imported a value from the photos index, which loaded the Expo adapters for every user of the parking module. Removed; the photo store checks the names (D-36).
4. Clean-up starts 250 ms after the first list is shown, once per start (D-36). It truncates the log file after expired rows were deleted.
5. Photos stay in memory until Save (D-34); leaving the form leaves no file (T-PHOTO-088).
6. Prebuild in a copy of the repository (not committed): Android app manifest has CAMERA, WRITE_EXTERNAL_STORAGE with maxSdkVersion 32, and every blocked permission including INTERNET as tools:node="remove"; `check-apk-permissions.mjs --release` passed on it. Library manifests: their extra permissions are in the blocked list, their components have exported="false". iOS Info.plist has only the camera text and the add-only photo text, and data protection Complete.

## Not verified
- Gradle, the merged APK manifest, apkanalyzer, GitHub Actions, the device check and Maestro on an emulator.
- Camera, system photo picker, gallery save and its permission on Android 12L and older, Android 13 and later and iOS; the pending result after Android closes the app; the real re-encode and that the native encoder drops GPS (the second strip is tested).
- The Maestro flow only checks that the photo section and note show. The camera and picker are not automated.

## Left for later
- The viewer has no zoom or swipe on purpose. The removal of a saved photo is final only on Save.
