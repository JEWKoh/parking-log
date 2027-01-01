# Part 4 design: store

Contracts, limits and constants live in SPEC.md (sections 4.1, 12 and 13). This file does not redefine them. Part 4 changes configuration, scripts, workflows and documents, and adds little app code: the form back handling check, a content-width limit, one policy line and the sheet inset (F-UI-14). The test files named here are written before the code and fail until it exists.

## 1. Purpose and boundaries

| Area | Owns | Never does |
|---|---|---|
| app.json, app.config.ts | Version, version code, target SDK, orientation, iOS keys | Hold a key, a password or a secret |
| scripts/check-store-package.mjs | Reads an `.aab` or `.apk`, applies the rules of F-STORE-06 | Sign, upload or call the network |
| .github/workflows | `store-check` (pull requests), `store-release` (by hand), `pages` | Share a secret with another workflow |
| store/, docs/privacy, STORE-CHECKLIST.md, docs/release-tests.md | Listing text, answers, policy page, owner steps, runbook | Make a claim the code does not support |
| src/shared, src/screens | `MAX_CONTENT_WIDTH`, `POLICY_URL`, the content frame, the policy line | New services, new storage |

## 2. Files

| File | Content |
|---|---|
| app.json | `orientation` default, `predictiveBackGestureEnabled` false (D-59), iOS `infoPlist`, `privacyManifests` |
| app.config.ts | `versionCode`, `buildNumber` from STORE_BUILD_NUMBER (default 1, invalid stops), `targetSdkVersion` 36, `compileSdkVersion` 37, iOS `deploymentTarget` 16.4 (D-50) |
| src/shared/constants.ts | `MAX_CONTENT_WIDTH` (640), `POLICY_URL` |
| src/shared/components/screen-container.tsx | Centres its children and limits the width to MAX_CONTENT_WIDTH |
| src/shared/components/sheet.tsx, src/screens/photo-viewer.tsx | Bottom inset (F-UI-14) |
| src/screens/building-sheet.tsx | The "Privacy policy" line at the end of the list |
| scripts/check-store-package.mjs | Package check, a `--manifest` and `--files` input for tests, a command line `node scripts/check-store-package.mjs <file>...` |
| scripts/make-icons.mjs | Also writes `store/icons/play-512.png`, `store/icons/appstore-1024.png` and `store/icons/play-feature-1024x500.png` |
| scripts/set-ios-signing.mjs | Manual signing of the app target only |
| .github/workflows/store-check.yml, store-release.yml, pages.yml | See section 4 |
| store/listing.md, data-safety.md, app-privacy.md, screenshots/README.md, icons/ | Listing material |
| docs/privacy/index.html | The policy page |
| STORE-CHECKLIST.md, docs/release-tests.md | Owner steps and the manual quality runbook |

## 3. Version and target

`package.json` `version` is the only version name. `app.config.ts` reads STORE_BUILD_NUMBER, accepts a whole number from 1 to 2100000000 (Play limit, D-45), and sets `android.versionCode` to it and `ios.buildNumber` to its text. CI sets it from `github.run_number`. A local build without it gets 1. `expo-build-properties` gets `targetSdkVersion` 36 and `compileSdkVersion` 37 (the React Native default) next to the shrink flags.

### 3.1 iOS keys

`ios.infoPlist.ITSAppUsesNonExemptEncryption` is false. `ios.deploymentTarget` is 16.4: the Expo modules in the dependency tree declare 16.4 in their podspecs, so 15.1 would not build (the rule in F-STORE-07 is 15.1 or higher). `ios.privacyManifests` has `NSPrivacyTracking` false, an empty `NSPrivacyTrackingDomains`, an empty `NSPrivacyCollectedDataTypes`, and one `NSPrivacyAccessedAPITypes` entry per category with the union of the reasons in the manifests of the installed packages (D-50): FileTimestamp (C617.1, 0A2A.1, 3B52.1), UserDefaults (CA92.1), DiskSpace (E174.1, 85F4.1), SystemBootTime (35F9.1).

## 4. Workflows

| Workflow | Trigger | Jobs | Secrets |
|---|---|---|---|
| store-check | pull_request | `android` (prebuild, `bundleRelease`, `assembleRelease` with the public debug key, package check), `ios` (macOS, Xcode version gate, simulator build, unsigned archive) | none |
| store-release | workflow_dispatch with a platform choice, environment `store` | `check-secrets`, `android`, `ios`, `release` | the eight names in STORE-CHECKLIST.md |
| pages | push to main on `docs/privacy`, workflow_dispatch | `deploy` | none (GitHub Pages permissions only) |

Every `uses:` is a full SHA. Gradle builds the `.aab` and `.apk` with the debug key (the generated project signs with it by default, and the Expo template is not in the repository to patch safely). The release workflow then replaces that signature: `apksigner` for the `.apk`, `jarsigner` for the `.aab` after the debug signature files are removed. Passwords reach these tools only as `env:` references of the step that needs them. The keystore is written from a secret into `$RUNNER_TEMP`, its path comes from the environment, and an `if: always()` step deletes it. A secret is never echoed. The key alias is the one value that appears on a command line (the log masks it). `scripts/set-ios-signing.mjs` writes the team and profile into the app target of the generated project and turns off separate signing of the Pods targets. The `.ipa` is signed by `xcodebuild` with a temporary keychain that the same step creates and the `always()` step deletes. The `release` job downloads the three artifacts, adds a CycloneDX SBOM from `npm sbom`, and creates the GitHub Release (the only job with `contents: write`).

## 5. Package check

Input: files. For an `.apk` or `.aab` the script lists the zip entries, reads the manifest with the `aapt2` that the runner has (or a small decoder for the test samples, see section 6), and reads each `.so`: the zip entry data offset must be a multiple of 16384 for a stored library, and each ELF `PT_LOAD` `p_align` must be at least 16384. Output: one line per failure, `file: rule`, and exit code 1. The size rule line and the line of a passing file give the measured size in MB with one decimal. The size limit is one constant per file type, MAX_APK_MB 112 and MAX_AAB_MB 76 (D-53); the line names the limit of the type that was checked. The constants are at the top of the file and named in the test.

## 6. Test files

| File | Tests |
|---|---|
| tests/config/app-config.test.ts, tests/config/store-config.test.ts | T-STORE-004, 006, 009 to 012, 018 to 020, 040 |
| tests/screens/back-handling.test.tsx | T-STORE-001 to 003 |
| tests/screens/large-screens.test.tsx | T-STORE-005, 007, 008 |
| tests/screens/policy-link.test.tsx | T-STORE-034, 035 |
| tests/screens/sheet-inset.test.tsx | T-UI-029 to T-UI-031 |
| tests/scripts/store-package.test.ts | T-STORE-013 to 017, 046 |
| tests/scripts/store-workflows.test.ts | T-STORE-021 to 027, 041 to 044 |
| tests/scripts/store-listing.test.ts | T-STORE-028 to 033, 036 to 039, 045 |

## 7. Not run in the sandbox

Gradle, Xcode, an emulator, a signed build and the store consoles. The workflows are checked by structure tests and by parsing, and run on GitHub only after the owner sets the secrets and the environment. The result of each check is written in PROGRESS.md and `docs/release-tests.md` as "run" or "not run".
