# Part 4 requirements: store

Source of truth for contracts, limits and constants is SPEC.md (section 13 for this Part). This file only lists requirements, their scenarios and their planned tests. Nothing here redefines a value.

## ID format (read by scripts/check-traceability.mjs)

- A requirement starts with a line `### F-<AREA>-<nn>: <title>   (Part 4)` or `### NF-<AREA>-<nn>: <title>   (Part 4)`. AREA is 2 to 5 capital letters.
- Each requirement block holds exactly one line `Scenarios: <SC-ids, comma separated>` and one line `Tests: <T-ids, comma separated>`.
- Scenario ID: `SC-<AREA>-<nn><letter>`, for example `SC-STORE-04a`. Its Gherkin scenario in `.kiro/specs/part-4-store/features/<name>.feature` carries the tags `@F-<AREA>-<nn>` (or `@NF-...`) and `@SC-<AREA>-<nn><letter>`. A scenario ID uses the number of its requirement, so `F-STORE-nn` and `NF-STORE-nn` never share a number.
- Test ID: `T-<AREA>-<nnn>`. The test name starts with the ID, for example `it('T-STORE-012: ...')`, written as a plain `it(` or `test(` call. Each T-ID covers exactly one requirement and one scenario. design.md section 6 maps files to tests.
- Every requirement has at least one scenario and one test. Numbers are never reused. Part 4 adds one area, STORE: F-STORE-01 to F-STORE-15, NF-STORE-16 and NF-STORE-17, T-STORE-001 to T-STORE-047. It also adds F-UI-14 (Part 1 file, T-UI-029 to T-UI-031). Test numbers inside an area may skip.
- The traceability script reads every folder in `.kiro/specs` together. The Part 4 tests are written in batches 4.2 and 4.3, so until they exist `npm run traceability` reports each missing test as "test T-STORE-nnn not found" and nothing else. This is expected between the spec commit and the end of batch 4.3.
- No new error code is added. No new runtime package is added (NF-STORE-16).

Areas: STORE (Android build, iOS config, CI, listing, policy, checklist), UI (the inset fix F-UI-14, described in `.kiro/specs/part-1-records/requirements.md`).

Part 1 to 3 tests that Part 4 changes on purpose (the code batch updates them with the code, each in its own commit):
- tests/config/app-config.test.ts, where `predictiveBackGestureEnabled` was false and the orientation was portrait.
- T-CI-012 and T-CI-004 only if the Maestro flow or Dependabot file changes; they keep their assertions.
- The workflow tests that list workflow files (a check that every workflow is pinned) now see `store-check.yml`, `store-release.yml` and `pages.yml`.

## Android

### F-STORE-01: Predictive back and unsaved changes   (Part 4)

- R1. `android.predictiveBackGestureEnabled` SHALL be true in app.json.
- R2. WHEN the user goes back from the add or edit form with unsaved changes (the Android back button, the back gesture or the Close button) THE form SHALL answer the Android back button itself (a `hardwareBackPress` listener, because on Android 14 the key left the app without reaching `usePreventRemove`), SHALL ask "Discard changes?" and SHALL leave only after "Discard".
- R3. WHEN the form has no unsaved changes THE form SHALL close at once with no question. An open sheet or the photo viewer SHALL close first on back, and the form stays open.

Scenarios: SC-STORE-01a, SC-STORE-01b, SC-STORE-01c, SC-STORE-01d
Tests: T-STORE-001, T-STORE-002, T-STORE-003, T-STORE-047

### F-STORE-02: Edge to edge   (Part 4)

- R1. THE app config SHALL NOT turn edge to edge off (no `edgeToEdgeEnabled: false`), and no screen SHALL draw its content under a system bar.
- R2. THE shared screen container SHALL apply all four insets, the sheets SHALL follow F-UI-14, and the status bar style SHALL follow the colour mode.

Scenarios: SC-STORE-02a, SC-STORE-02b
Tests: T-STORE-004, T-STORE-005

### F-STORE-03: Tablets, landscape and split screen   (Part 4)

- R1. THE Android config SHALL NOT lock the orientation (`orientation` is `default`). The iOS app stays iPhone only (`supportsTablet` false).
- R2. THE content of every screen SHALL be at most MAX_CONTENT_WIDTH (640 dp) wide and centred, so a tablet shows the same layout as a phone, not a stretched one.
- R3. AT a width of 320 dp (split screen) or a height of 360 dp (landscape phone) every screen SHALL still scroll to its last element and no button SHALL be cut off.

Scenarios: SC-STORE-03a, SC-STORE-03b, SC-STORE-03c
Tests: T-STORE-006, T-STORE-007, T-STORE-008

### F-STORE-04: Version name and number   (Part 4)

- R1. THE version name SHALL come from `package.json` only and SHALL be semver (`major.minor.patch`).
- R2. THE Android version code and the iOS build number SHALL come from one value, the environment variable STORE_BUILD_NUMBER, a whole number from 1 to 2100000000. Without it the value is 1, and an invalid value stops the config with a message.
- R3. A larger STORE_BUILD_NUMBER SHALL give a larger version code, and the iOS build number SHALL be the same number as text.

Scenarios: SC-STORE-04a, SC-STORE-04b, SC-STORE-04c
Tests: T-STORE-009, T-STORE-010, T-STORE-011

### F-STORE-05: Target API 36 and release shrinking   (Part 4)

- R1. THE app config SHALL set `targetSdkVersion` and `compileSdkVersion` to TARGET_SDK_MIN (36) or higher through expo-build-properties, and keep code and resource shrinking on for release builds.

Scenarios: SC-STORE-05a
Tests: T-STORE-012

### F-STORE-06: The package check   (Part 4)

- R1. `scripts/check-store-package.mjs` SHALL read an `.aab` or an `.apk` (through the manifest and the file list) and fail when the target SDK is below 36, a native library (`.so`) is not 16 KB aligned (zip offset and ELF `p_align` of at least 16384), a permission is outside the allow list, INTERNET is present, the version name is not semver, the version code is missing, or the file is larger than its limit (MAX_APK_MB 112 for an `.apk`, MAX_AAB_MB 76 for an `.aab`, R4). A `WRITE_EXTERNAL_STORAGE` entry without `android:maxSdkVersion="32"` SHALL fail as well, like in `check-apk-permissions.mjs`. The manifest of the `.apk` is used for the `.aab` too (an `.aab` holds a binary manifest that `apkanalyzer manifest print` cannot read); the release steps say so.
- R2. EACH failure SHALL name the file and the rule. A good sample SHALL pass.
- R3. THE size rule line SHALL give the measured size in MB with one decimal next to the limit, for example `size is 113.4 MB, above the 112 MB limit`, and the line of a passing file SHALL give its size too.

- R4. THE size limit SHALL depend on the file type: an `.apk` at most 112 MB and an `.aab` at most 76 MB. The numbers are our own, about 20 percent above the sizes measured in CI run 53004696317 (`.apk` 92.9 MB with four processor types, `.aab` 63.1 MB), not store rules (D-53). No processor type or library is removed to meet them.

Scenarios: SC-STORE-06a, SC-STORE-06b, SC-STORE-06c, SC-STORE-06d, SC-STORE-06e, SC-STORE-06f, SC-STORE-06g
Tests: T-STORE-013, T-STORE-014, T-STORE-015, T-STORE-016, T-STORE-017, T-STORE-046

## iOS

### F-STORE-07: iOS configuration   (Part 4)

- R1. THE iOS config SHALL set `ITSAppUsesNonExemptEncryption` to false, `supportsTablet` to false, and a deployment target of at least 15.1.
- R2. THE iOS config SHALL declare a privacy manifest (`ios.privacyManifests`) with `NSPrivacyTracking` false, no tracking domains, and the required-reason API entries that the dependencies need. A test lists the entries and their reasons.
- R3. THE camera text and the photo-library save text SHALL be plain sentences that say what the app does, and the config SHALL not ask for read access to the library.

Scenarios: SC-STORE-07a, SC-STORE-07b, SC-STORE-07c
Tests: T-STORE-018, T-STORE-019, T-STORE-020

## CI and release

### F-STORE-08: The store-check workflow   (Part 4)

- R1. `.github/workflows/store-check.yml` SHALL run on pull requests with read-only permissions and no secret, and SHALL pin every action to a full commit SHA.
- R2. ITS Android job SHALL build the `.aab` (`bundleRelease`) and the `.apk` without a real key, name them `parking-log-store-check.*`, and run `scripts/check-store-package.mjs` on both.
- R3. ITS iOS job SHALL run on a macOS runner, fail when `xcodebuild -version` reports a major version below 26, and build the simulator app and an unsigned archive.

Scenarios: SC-STORE-08a, SC-STORE-08b, SC-STORE-08c
Tests: T-STORE-021, T-STORE-022, T-STORE-023

### F-STORE-09: The store-release workflow   (Part 4)

- R1. `.github/workflows/store-release.yml` SHALL start only from `workflow_dispatch`, run in the environment `store`, and be the only workflow that names a secret.
- R2. ITS first step SHALL check every secret of the chosen platform and stop with the name of the first missing one. No step SHALL print a secret.
- R3. IT SHALL build and sign the `.aab` and `.apk` with the upload key, sign the `.ipa`, upload the three files as artifacts, publish the signed `.apk` and an SBOM to a GitHub Release tagged `v<version>` that stays a draft until the owner publishes it after the manual checks, and never submit to a store.
- R4. AN `if: always()` step SHALL delete the key and profile files. The keystore path SHALL come from the environment only, and no key file is in the repository.
- R5. THE job `check-secrets` SHALL also stop the run when a release `v<version>` already exists, before any build starts.
- R6. THE release notes SHALL say the apk is signed with the upload key and is for sideloading only, because it does not update a copy installed from Play.
- R7. THE build number of a run SHALL be `run_number * 100 + run_attempt`, so a re-run of the jobs gets a new, larger code.
- R8. THE run SHALL ask for the platform: android (default), ios or both. Only the secrets of that platform SHALL be needed. A run for ios alone SHALL create no GitHub Release.
- R9. THE provisioning profile SHALL be set on the app target only (`scripts/set-ios-signing.mjs`), never on the `xcodebuild` command line, because Xcode refuses a profile on a Pods target.

Scenarios: SC-STORE-09a, SC-STORE-09b, SC-STORE-09c, SC-STORE-09d, SC-STORE-09e, SC-STORE-09f, SC-STORE-09g, SC-STORE-09h
Tests: T-STORE-024, T-STORE-025, T-STORE-026, T-STORE-027, T-STORE-043, T-STORE-044

## Listing, policy and checklist

### F-STORE-10: Listing text within limits   (Part 4)

- R1. `store/listing.md` SHALL hold, for Google Play: name (30), short description (80), full description (4000); for the App Store: name (30), subtitle (30), promotional text (170), description (4000), keywords (100 bytes), what's new (4000). The limits are in SPEC 13.
- R2. IT SHALL also hold the category, the release notes and the age rating answers, and SHALL NOT claim that the app is certified, audited or fully secure. The iPhone text SHALL NOT say "no network access", because iOS has no system block; it says the app's own code makes no network request.

Scenarios: SC-STORE-10a, SC-STORE-10b
Tests: T-STORE-028, T-STORE-029

### F-STORE-11: Data safety and App Privacy answers   (Part 4)

- R1. `store/data-safety.md` and `store/app-privacy.md` SHALL state that the developer collects and shares no data, name the phone's own backup, and name the camera, the gallery save and the permissions that the app config asks for, and no others.
- R2. EVERY dependency of `package.json` SHALL be named in a table in `store/data-safety.md` with a one-line note on whether it sends data. The note says "None known", because the packages were not read line by line. The backup note says Android cloud backup holds the database folder only, as SECURITY section 3 does.

Scenarios: SC-STORE-11a, SC-STORE-11b
Tests: T-STORE-030, T-STORE-031

### F-STORE-12: The privacy policy page   (Part 4)

- R1. `docs/privacy/index.html` SHALL state: what is stored; that it stays on the phone apart from the phone's own backup; that the app's own code makes no network request (no claim that iOS blocks the network); that photos are deleted after 30 days and records after 60; that a strength score per level and building is remembered up to 180 days after the last visit; how to delete everything; the camera use; saving to and choosing from the gallery; that the app cannot browse or delete gallery photos; and the GitHub issues page as contact.
- R2. `.github/workflows/pages.yml` SHALL publish `docs/privacy` to GitHub Pages with pinned actions and the permissions `contents: read`, `pages: write` and `id-token: write` only.

Scenarios: SC-STORE-12a, SC-STORE-12b
Tests: T-STORE-032, T-STORE-033

### F-STORE-13: The policy link in the app   (Part 4)

- R1. THE building list sheet SHALL end with one small line "Privacy policy" (`caption` type, 48 dp target) that opens POLICY_URL in the phone's browser through `Linking.openURL`. It is not a network call of the app.
- R2. THE URL SHALL be one constant, an `https` address, and the app SHALL stay free of the INTERNET permission.

Scenarios: SC-STORE-13a, SC-STORE-13b
Tests: T-STORE-034, T-STORE-035

### F-STORE-14: Icons and screenshots   (Part 4)

- R1. `scripts/make-icons.mjs` SHALL also write the Play icon (512 by 512, PNG) and the App Store icon (1024 by 1024, no transparent pixel) from the existing art, with no new drawing and no new colour. Real screenshots only, in `store/screenshots/`, never mock-ups.
- R2. EVERY PNG in `store/screenshots/` SHALL be a phone size accepted by Play (each side 320 to 3840 px, long side at most 2.3 times the short side) with no alpha. `store/screenshots/README.md` SHALL list what is missing.
- R3. `scripts/make-icons.mjs` SHALL also write the feature graphic that Play requires (1024 by 500, PNG with no alpha) from the same art, with no text.

Scenarios: SC-STORE-14a, SC-STORE-14b, SC-STORE-14c
Tests: T-STORE-036, T-STORE-037, T-STORE-045

### F-STORE-15: Owner checklist and release runbook   (Part 4)

- R1. `STORE-CHECKLIST.md` SHALL list, in order, every step only the owner can do, and SHALL name every secret that `store-release.yml` reads, the environment `store` and the Pages setting. A test compares the secret names of the workflow with the file.
- R2. `docs/release-tests.md` SHALL list the nine quality checks of SPEC 13 with a status "run" or "not run" each, and SHALL hold no measured number for a check marked "not run".

Scenarios: SC-STORE-15a, SC-STORE-15b
Tests: T-STORE-038, T-STORE-039

### NF-STORE-16: No new permission, package or network use   (Part 4)

- R1. Part 4 SHALL add no runtime dependency, no Android permission and no network call. The allowed permissions stay CAMERA and WRITE_EXTERNAL_STORAGE (up to SDK 32).
- R2. ONLY `store-release.yml` SHALL name a secret (`secrets.` other than `GITHUB_TOKEN`), and no workflow other than `store-release.yml` SHALL have write permission to contents.

Scenarios: SC-STORE-16a, SC-STORE-16b
Tests: T-STORE-040, T-STORE-041

### NF-STORE-17: Earlier CI stays as it was   (Part 4)

- R1. THE job names of `ci.yml` and the `device-check` rules of SPEC 12 SHALL not change. The device check runs on the release build (shrunk, as the store build).

Scenarios: SC-STORE-17a
Tests: T-STORE-042
