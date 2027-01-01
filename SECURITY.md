# SECURITY.md

Parking Log is an offline app with no server, no account and no network use in release builds. This file lists what it protects, how, and what it does not do. It makes no claim of certification or audit, and no claim that the app is fully secure. Controls are marked "met" only with a named test that exists and passes in `npm test`. Checks that run only in GitHub Actions are named as such and have not been run in the sandbox.

## Reporting a problem

Please report a vulnerability through GitHub private vulnerability reporting for this repository (Security tab, "Report a vulnerability"). Do not open a public issue for a security problem.

## 1. Threat model (updated each Part)

**Assets:** the records of where the user parked (building, zone, level, lot number, date), up to three photos per record, and the strength scores of levels per building that the Trends tab and the form chips use. These are personal data. Nothing else is held: no account, payment, location or secret.

**Actors and threats**

| Threat | Mitigation | Proof |
|---|---|---|
| Another app on the phone reads the database | Private app storage only, no content provider, no file sharing, only the launcher exported | T-SEC-015, T-SEC-016, T-SEC-018 |
| Someone with the unlocked phone looks at the app | Not defended. The phone's lock screen is the protection (see "Not added") | none |
| Data leaves the phone over the network | No network code, lint rule against network APIs, no INTERNET permission in release builds, CI inspects the APK (step "Fail if the APK manifest holds a blocked permission" passed on the built release APK, [run 53062176359](https://github.com/JEWKoh/parking-log/actions/runs/53062176359)) | T-SEC-009, T-SEC-014, T-CI-003 |
| Malicious text in a field (SQL text) | Bound parameters, constant SQL, lint rules, read connection with `query_only` | T-SEC-001, T-SEC-011, T-DB-006 |
| Malicious link that opens the app | Links open a tab at most and never change data or fill a form; route parameters are checked | T-SEC-007, T-SEC-008 |
| Corrupt or hostile database content | Strict row parsers, STRICT tables, CHECK constraints, `quick_check` on open | T-DB-007, T-DB-009, T-DB-011 |
| Deleted data stays readable in the file | `secure_delete`, checkpoint after clean-up (a busy checkpoint is retried, then reported), tests search the file and the -wal file | T-SEC-002, T-SEC-003, T-SEC-004 |
| Personal details leak through logs or errors | No logging of fields, lint rule against console in src, plain errors | T-SEC-005, T-SEC-006, T-SEC-022 |
| Vulnerable or hostile dependency | Exact versions, lockfile, `npm ci`, Dependabot, audit, dependency review, CodeQL, mobsfscan on the source and the generated Android project (CI workflow, on every pull request) | T-SEC-020, T-SEC-021, T-CI-001, T-CI-004 |
| Hostile or oversized picked image | Decoded and re-encoded as JPEG with the longest side at most 1600 px; metadata segments (Exif with GPS, XMP) stripped again from the bytes; anything that is not a JPEG or cannot be decoded is refused with a plain message | T-SEC-028, T-SEC-029, T-SEC-032, T-SEC-033, T-PHOTO-026, T-PHOTO-027 |
| Photo files read or changed by name from outside | Files sit in the app's document folder under generated names; every store call and every database row checks the name before use | T-SEC-030, T-SEC-031, T-DB-034 |
| The app deletes, edits or reads the user's gallery | The gallery port has only "pick" (system picker) and "save"; a lint rule allows only `saveToLibraryAsync` and the write-only permission calls, in one adapter file; a test scans src for delete, album, edit and list functions | T-SEC-034, T-SEC-035, T-SEC-036, T-SEC-038, T-PHOTO-050, T-PHOTO-063 |
| Temporary camera or picker files stay behind | Discarded after the app copy is made, leftovers cleared when the app opens | T-PHOTO-030, T-PHOTO-065 |
| A photo shows in the app switcher | The full-screen viewer draws its own cover while the app is inactive | T-SEC-042 |
| The phone's own backup holds an old copy | Android cloud backup is limited to the database folder; an iPhone backup also holds the photos; Delete all my data says the next backup replaces the copy | T-SEC-015, T-SEC-016, T-DATA-001 |
| The Trends code writes or changes data | The trends reader uses only the connection with `PRAGMA query_only = ON`, sends constant SELECT statements with bound values and offers no write function; a lint rule keeps the trends module away from write repositories and Expo | T-SEC-050, T-SEC-051, T-ARC-010, T-ARC-013 |
| Old records and scores stay readable after they expire | Records older than 60 days (not the most recent parking) are applied to the scores and deleted in one transaction when the app opens, `secure_delete` is ON and the -wal file is truncated; scores of a building are deleted 180 days after its last visit; a failed clean-up changes nothing | T-SEC-052, T-SEC-053, T-EXP-010, T-EXP-011 |
| Details in logs from trends or clean-up | Nothing is written to the console while trends are read or records expire | T-SEC-054 |
| Debug or test builds used as a store build | Test APK is named `parking-log-test.apk` and published only as a CI artifact. Store builds are made by `store-release` by hand, in the protected environment `store`, signed with the owner's upload key; `store-check` builds with the public debug key and uploads nothing | SPEC.md section 12 |
| The release key or a store secret leaks | Secrets exist only in the environment `store` and are read only by `store-release.yml`, by hand, after the owner approves; each is passed through `env:` only, never echoed; a first step names a missing one; an `always()` step deletes the key files; no key file is in the repository (T-STORE-024 to T-STORE-027, T-STORE-041). `store-check` has no secret and read-only permissions (T-STORE-021) | T-STORE-021, T-STORE-024 to T-STORE-027, T-STORE-041 |
| The policy link or page used to send data out | The line opens the phone's browser with a constant https address; the app asks no INTERNET permission and the page has no script, image or tracker | T-STORE-032, T-STORE-034, T-STORE-035 |
| A build with an old target level or unaligned libraries reaches a store | Package check in `store-check` and `store-release` (T-STORE-013 to T-STORE-017) | T-STORE-013 to T-STORE-017 |

**Out of scope:** a stolen and unlocked phone, a rooted or tampered phone, and a compromised operating system.

## 2. OWASP MASVS 2.1 checklist

Status words: met (with proof), not applicable (with reason), not met (with risk). Test IDs are in `.kiro/specs/part-1-records/requirements.md`.

| Control | Status | Proof, reason or risk |
|---|---|---|
| MASVS-STORAGE-1 Secure storage of sensitive data | partly | The database sits in the app's private storage (platform default of expo-sqlite, not tested here). Tested: file sharing keys absent (T-SEC-017), only the launcher exported (T-SEC-018), iOS data protection Complete (T-SEC-019). The Android backup rules are tested (T-SEC-015, T-SEC-016) but backup copies leave the phone under Google's or Apple's rules. No separate password (see "Not added") |
| MASVS-STORAGE-2 No leakage of sensitive data | met | Logs: T-SEC-005, T-SEC-006 (lint rule, so no console calls in src), and none while trends are read or records expire (T-SEC-054); expired records, their photo names and forgotten scores are gone from the database file and the -wal file (T-SEC-052, T-SEC-053); deleted text: T-SEC-002, T-SEC-003, T-SEC-004, and after delete all with photos T-DATA-010. Photo temporary files: T-PHOTO-030, T-PHOTO-065. Photos carry no GPS or other metadata: T-SEC-032. Photo files are never in shared storage; a photo taken in the app is also saved to the gallery on purpose, as the form says |
| MASVS-CRYPTO-1 Strong cryptography | not applicable | The app has no cryptography of its own; the phone encrypts storage. UUIDs come from platform crypto (D-06) |
| MASVS-CRYPTO-2 Key management | not applicable | The app holds no keys |
| MASVS-AUTH-1 Authentication protocols | not applicable | No account, no server |
| MASVS-AUTH-2 Local authentication | not applicable | No app lock by design (see "Not added") |
| MASVS-AUTH-3 Step-up authentication | not applicable | No sensitive operation behind a second factor; deleting data asks for a confirmation only |
| MASVS-NETWORK-1 Secure network traffic | met | No network API in src (T-SEC-009), INTERNET blocked in release (T-SEC-014), cleartext off (T-SEC-018). The APK manifest check (T-CI-003 tests the script) ran in the build job on GitHub and passed on the built release APK ([run 53062176359](https://github.com/JEWKoh/parking-log/actions/runs/53062176359), run number 36) |
| MASVS-NETWORK-2 Identity pinning | not applicable | The app makes no network connection |
| MASVS-PLATFORM-1 Secure IPC | met | Only the launcher is exported (T-SEC-018); the Trends tab adds no component. Links open a tab and change nothing (T-SEC-007). Bad route values show not-found (T-SEC-008) |
| MASVS-PLATFORM-2 Secure WebView use | not applicable | No WebView; none may be added |
| MASVS-PLATFORM-3 Secure UI | partly | Plain errors (T-SEC-022, T-PHOTO-085). A neutral cover shows when the app state is inactive or background, also above open lists and the photo viewer (T-SEC-023, T-SEC-025, T-SEC-042). On Android 13 and later the recents screenshot is switched off (T-SEC-026) and FLAG_SECURE is not used, so the user's own screenshots work. The OS decides when it takes the app-switcher snapshot, so none of this is proven on a device |
| MASVS-CODE-1 Up-to-date platform version | met; CI check passed | `targetSdkVersion` 36 and `compileSdkVersion` 37 are set explicitly (T-STORE-012), and `scripts/check-store-package.mjs` fails a package below target 36, with a 64-bit library not aligned to 16 KB, with INTERNET or a permission outside the list (T-STORE-013 to T-STORE-017). `store-check` runs it on pull requests on GitHub: in run 53008043254 (2af218a) the android job passed on a real .apk (92.9 MB) and .aab (63.1 MB). The iOS minimum is 16.4 and the Xcode 26 gate passed in the iOS job (attempt 2; attempt 1 was cancelled without a runner) |
| MASVS-CODE-2 Enforced updates | not applicable | No server to enforce from; updates come through the store |
| MASVS-CODE-3 Components without known vulnerabilities | partly | Exact versions and lockfile (T-SEC-020), no analytics or crash packages (T-SEC-021), workflows pinned (T-CI-001), Dependabot configured (T-CI-004). Audit, dependency review, CodeQL and mobsfscan run in the CI workflow on every pull request. `store-release` writes a CycloneDX SBOM (`npm sbom`) for each release; it has not run |
| MASVS-CODE-4 Validate and sanitise untrusted input | met | Names, zones, lot, level and dates are checked in the service and by database constraints (T-BLD-001, T-ZONE-001, T-PARK-010, T-DATE-003, T-DATE-004, T-DB-007, T-DB-011). SQL text: T-SEC-001. Routes: T-SEC-008. Images: T-SEC-029, T-SEC-033, T-PHOTO-026. Photo file names: T-SEC-030, T-SEC-031, T-DB-034. Photo rows: T-DB-033 |
| MASVS-RESILIENCE-1 Platform integrity validation | not applicable | Not added on purpose (see "Not added") |
| MASVS-RESILIENCE-2 Anti-tampering | not applicable | Not added on purpose |
| MASVS-RESILIENCE-3 Anti-static analysis | not met | Release code is shrunk (T-SEC-019) but not obfuscated beyond that. Risk: low, the app holds no secrets and the source is public |
| MASVS-RESILIENCE-4 Anti-dynamic analysis | not applicable | Not added on purpose; release builds are not debuggable (the config removes the debuggable flag, T-SEC-018 checks the manifest) |
| MASVS-PRIVACY-1 Minimise data access | met | The Trends screen adds no permission, no package and no chart library (T-SEC-055). The app asks only for CAMERA and WRITE_EXTERNAL_STORAGE, the second limited to Android 12L and older (maxSdkVersion 32) to save a taken photo to the gallery; location, audio, reading storage or media, media location and VIBRATE stay blocked (T-SEC-013, T-SEC-024, T-SEC-039, T-SEC-040). The camera permission is asked only when the user presses Take photo, and the gallery save permission only when a taken photo is saved on Android 12L or older (T-PHOTO-070, T-PHOTO-074). Choosing photos uses the system picker and asks for no permission (T-PHOTO-072). iOS asks for the camera and for adding photos only, never for reading the library (T-SEC-041). The APK check is an allow list with the maxSdkVersion rule (T-CI-007 to T-CI-009, T-CI-025); it ran on GitHub on the built release APK and passed ([run 53062176359](https://github.com/JEWKoh/parking-log/actions/runs/53062176359)) |
| MASVS-PRIVACY-2 Prevent identification | met | No account or identifier in the data model, no analytics or ads packages (T-SEC-021), location permissions blocked (T-SEC-013) |
| MASVS-PRIVACY-3 Transparency about data | met | `docs/privacy/index.html` is published by `pages.yml` (the workflow succeeded, [run 53062176412](https://github.com/JEWKoh/parking-log/actions/runs/53062176412)) at https://jewkoh.github.io/parking-log/privacy/; the app links to it in one line of the building list (T-STORE-034, T-STORE-035). Store answers are in `store/data-safety.md` and `store/app-privacy.md` and name every dependency (T-STORE-030, T-STORE-031). The table below is the source |
| MASVS-PRIVACY-4 User control over data | met | Delete all my data (T-DATA-001 to T-DATA-004, with photo files T-DATA-010, T-DATA-011, and with the strength scores T-DATA-020, T-DATA-021), records expire after 60 days (T-EXP-001), the list says so (T-EXP-016), remove a photo (T-PHOTO-087, T-PHOTO-092), delete a record (T-PARK-005, T-PARK-006), a building (T-BLD-010 to T-BLD-012), a zone (T-ZONE-009 to T-ZONE-011) |

## 3. Personal data

The developer receives no data. All of it stays on the phone, except the copy the phone's own backup may make to the user's Google or Apple account.

| Kind | Purpose | Retention | Deletion |
|---|---|---|---|
| Building name (and Home mark) | Say where the user parked | Until the user deletes the building (only possible when no parking uses it) | Delete the building, or Delete all my data |
| Zone name | Say where in a large building | Until the user deletes the zone | Delete the zone, or Delete all my data |
| Level, lot number, date | Find the car again | Until the user deletes the record, or until it is more than 60 days old when the app opens (the most recent parking is always kept; day 60 stays, day 61 goes) | Delete the record, or Delete all my data |
| Photos | Remember the spot | Deleted when the app opens once they are more than 30 days old (day 30 is kept). The photos of the most recent parking are kept. The record itself stays | Remove the photo, delete the record, or Delete all my data. A photo taken in the app is also saved to the gallery; the app never touches that copy. Android: photos are not in the cloud backup (only the database folder is); on Android 12 and later they move in a phone-to-phone transfer. iPhone: photos are in the phone's backup |
| Level strength scores (memory of expired records, per building and level) | Show the usual levels on the Trends tab and as chips on the form | Until 180 days after the last visit to that building (day 180 stays, day 181 goes; a saved record counts as a visit). The scores of records that still exist are worked out on reading and not stored | Delete the building, or Delete all my data |
| Policy link | None. The "Privacy policy" line opens the policy page in the browser; the browser makes the request and the app sends no data | None | Not applicable |
| Copy in the phone's own backup | Restore after a phone change | Set by Google or Apple | Replaced by the phone's next backup after Delete all my data; the user can also delete backups in the phone's settings |

No location, contact, identifier, usage statistics or crash data is collected.

Storage and logging controls:

- iOS data protection class Complete: `app.config.ts` sets `com.apple.developer.default-data-protection` to `NSFileProtectionComplete`.
- The app logs nothing from the user's records: the lint rule `no-console` is an error (`eslint.config.js`) and `src` has no `console` call.
- The write-ahead log file is truncated: `src/shared/db/index.ts` runs `PRAGMA wal_checkpoint(TRUNCATE)`. Together with `secure_delete`, tests search the database files for deleted text.
- Tables are `STRICT` and have `CHECK` rules on names, levels, lot numbers, dates, positions and scores (`src/shared/db/migrations.ts`).

## 4. Not added, on purpose

| Item | Reason |
|---|---|
| Separate database password (SQLCipher) | The key would sit in the Android Keystore, which is never backed up, so a restored backup could not be opened. The phone's own storage encryption protects the file instead |
| Screenshot blocking | It would stop the user's own screenshots, which help when finding the car. The app holds no accounts, payments or secrets |
| App lock | It would slow down finding the car, and the app holds no accounts, payments or secrets |
| Root detection | Same reasons; it also blocks honest users with modified phones |
| Tamper detection | Same reasons; the source is public and nothing in the app is secret |
| Analytics, advertising and crash-reporting libraries | They would collect data the app does not need |
| Network permission in release builds | Nothing in the app needs the network |

## 5. Known gaps

- The neutral cover for the app switcher is best effort (T-SEC-023, T-SEC-025). Needs a real device: open the building list, press Home or open the app switcher, and check that Android 13+, Android 12 and older, and iOS show no building names (the cover on Android 12 and older and on iOS, setRecentsScreenshotEnabled on Android 13+). Check also that a normal screenshot still works.
- NOCASE name matching treats non-ASCII capitals as different letters (D-16).
- MainActivity uses launchMode singleTask (Expo's default), which mobsfscan reports as task hijacking (StrandHogg). The rules `android_task_hijacking1` and `android_task_hijacking2` are ignored in `.mobsf` (D-26). MainActivity now also has an empty taskAffinity (T-SEC-027), but mobsfscan still reports both rules because the source manifest has no uses-sdk, so the scanner assumes target SDK 26. The app targets a much higher SDK, where the platform fixes both issues (D-28). The ignore of `android/app/src/debug` and `debugOptimized` stays for the dev-only cleartext flag.
- The Maestro flow in `.maestro/` passes in CI on GitHub (device check run 52939199510). A test checks its text against `src` (T-CI-012), and the device check runs on pull requests as a non-required check (T-CI-013, D-29). The emulator step runs `scripts/device-check.sh` (T-CI-022..024), which uploads the device log of the empty test emulator with the screenshots. The log holds no user data, and the app writes no logging for it (D-32).
- The 60-day expiry, the strength scores and the Trends screen have been tested only with the test database and stand-ins. Expiry on a phone, the Trends tab and the chips on a device and the added Maestro steps (the Trends tab, 4 and 8 weeks) have not run here. The flow cannot check expiry or chips, because a fresh app has no old records.
- The splash screen has not been seen on a device: the device check takes no screenshot of it.
- Photos have not been tried on a device or emulator: the camera, the system photo picker, the gallery save with and without the permission (Android 12L and older, Android 13 and later, iOS), the pending result after Android closes the app, and the image re-encode. The adapter tests use stand-ins for the Expo packages. The Maestro flow checks only that the photo section shows.
- The merged APK manifest with the photo packages has not been checked here. `expo prebuild` in a copy of the repository gave an app manifest with CAMERA, WRITE_EXTERNAL_STORAGE (maxSdkVersion 32) and every blocked permission, INTERNET included, marked `tools:node="remove"`, and `scripts/check-apk-permissions.mjs --release` passed on it. The library manifests declare READ_EXTERNAL_STORAGE, READ_MEDIA_VISUAL_USER_SELECTED and INTERNET (removed by those entries) and two providers, a service and two activities, all with `exported="false"`. The media library plugin also sets `requestLegacyExternalStorage`, which only affects Android 10.
- `store-check` ran on GitHub (run 53008043254 on 2af218a): the android package check passed on a real .apk and .aab, and the iOS simulator build with an unsigned archive passed. `store-release` (including the iOS signing steps with a real profile and the SBOM and release steps) has not run, and no store screenshot exists. The release secrets are listed in STORE-CHECKLIST.md. The nine release checks in `docs/release-tests.md` are all not run.
- The iOS privacy manifest entries come from files in `node_modules` and Apple's page was not read (D-45, D-50). iOS has no system switch like Android's INTERNET block, so the "no network use" claim on iOS rests on the lint rule and the code.
- Checks that need an emulator, Gradle or GitHub Actions run in CI and are not run in the sandbox.
- Moderate dependency findings, when they appear, are recorded here with a reason and a review date.
