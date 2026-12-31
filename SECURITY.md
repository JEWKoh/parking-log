# SECURITY.md

Parking Log is an offline app with no server, no account and no network use in release builds. This file lists what it protects, how, and what it does not do. It makes no claim of certification or audit, and no claim that the app is fully secure. Controls are marked "met" only with a named test that exists and passes in `npm test`. Checks that run only in GitHub Actions are named as such and have not been run in the sandbox.

## Reporting a problem

Please report a vulnerability through GitHub private vulnerability reporting for this repository (Security tab, "Report a vulnerability"). Do not open a public issue for a security problem.

## 1. Threat model (updated each Part)

**Assets:** the records of where the user parked (building, zone, level, lot number, date), and from Part 2 the photos taken for them. These are personal data. Nothing else is held: no account, payment, location or secret.

**Actors and threats**

| Threat | Mitigation | Proof |
|---|---|---|
| Another app on the phone reads the database | Private app storage only, no content provider, no file sharing, only the launcher exported | T-SEC-015, T-SEC-016, T-SEC-018 |
| Someone with the unlocked phone looks at the app | Not defended. The phone's lock screen is the protection (see "Not added") | none |
| Data leaves the phone over the network | No network code, lint rule against network APIs, no INTERNET permission in release builds, CI inspects the APK (CI step not yet run) | T-SEC-009, T-SEC-014, T-CI-003 |
| Malicious text in a field (SQL text) | Bound parameters, constant SQL, lint rules, read connection with `query_only` | T-SEC-001, T-SEC-011, T-DB-006 |
| Malicious link that opens the app | Links open a tab at most and never change data or fill a form; route parameters are checked | T-SEC-007, T-SEC-008 |
| Corrupt or hostile database content | Strict row parsers, STRICT tables, CHECK constraints, `quick_check` on open | T-DB-007, T-DB-009, T-DB-011 |
| Deleted data stays readable in the file | `secure_delete`, checkpoint after clean-up (a busy checkpoint is retried, then reported), tests search the file and the -wal file | T-SEC-002, T-SEC-003, T-SEC-004 |
| Personal details leak through logs or errors | No logging of fields, lint rule against console in src, plain errors | T-SEC-005, T-SEC-006, T-SEC-022 |
| Vulnerable or hostile dependency | Exact versions, lockfile, `npm ci`, Dependabot, audit, dependency review, CodeQL, mobsfscan on the source and the generated Android project (CI workflow, not yet run) | T-SEC-020, T-SEC-021, T-CI-001, T-CI-004 |
| Hostile or oversized picked image (Part 2) | Decode and re-encode, size limit, reject on failure | not met yet: Part 2 |
| The phone's own backup holds an old copy | Backup is limited to the database folder; Delete all my data says the next backup replaces the copy | T-SEC-015, T-SEC-016, T-DATA-001 |
| Debug or test builds used as a store build | Test APK is named `parking-log-test.apk` and published only as a CI artifact until Part 4 | SPEC.md section 12 |

**Out of scope:** a stolen and unlocked phone, a rooted or tampered phone, and a compromised operating system.

## 2. OWASP MASVS 2.1 checklist

Status words: met (with proof), not applicable (with reason), not met (with risk). "Not met yet: Part N" means a later Part adds the control. Test IDs are in `.kiro/specs/part-1-records/requirements.md`.

| Control | Status | Proof, reason or risk |
|---|---|---|
| MASVS-STORAGE-1 Secure storage of sensitive data | partly | The database sits in the app's private storage (platform default of expo-sqlite, not tested here). Tested: file sharing keys absent (T-SEC-017), only the launcher exported (T-SEC-018), iOS data protection Complete (T-SEC-019). The Android backup rules are tested (T-SEC-015, T-SEC-016) but backup copies leave the phone under Google's or Apple's rules. No separate password (see "Not added") |
| MASVS-STORAGE-2 No leakage of sensitive data | met for Part 1; not met yet: Part 2 | Logs: T-SEC-005, T-SEC-006 (lint rule, so no console calls in src); deleted text: T-SEC-002, T-SEC-003, T-SEC-004. Photo temporary files: Part 2 |
| MASVS-CRYPTO-1 Strong cryptography | not applicable | The app has no cryptography of its own; the phone encrypts storage. UUIDs come from platform crypto (D-06) |
| MASVS-CRYPTO-2 Key management | not applicable | The app holds no keys |
| MASVS-AUTH-1 Authentication protocols | not applicable | No account, no server |
| MASVS-AUTH-2 Local authentication | not applicable | No app lock by design (see "Not added") |
| MASVS-AUTH-3 Step-up authentication | not applicable | No sensitive operation behind a second factor; deleting data asks for a confirmation only |
| MASVS-NETWORK-1 Secure network traffic | met in the app; CI check not yet run | No network API in src (T-SEC-009), INTERNET blocked in release (T-SEC-014), cleartext off (T-SEC-018). The APK manifest check (T-CI-003 tests the script) runs in the build job on GitHub and has not been run on a real APK |
| MASVS-NETWORK-2 Identity pinning | not applicable | The app makes no network connection |
| MASVS-PLATFORM-1 Secure IPC | met | Only the launcher is exported (T-SEC-018). Links open a tab and change nothing (T-SEC-007). Bad route values show not-found (T-SEC-008) |
| MASVS-PLATFORM-2 Secure WebView use | not applicable | No WebView; none may be added |
| MASVS-PLATFORM-3 Secure UI | partly | Plain errors (T-SEC-022). A neutral cover shows when the app state is inactive or background, also above open lists (T-SEC-023, T-SEC-025). On Android 13 and later the recents screenshot is switched off (T-SEC-026) and FLAG_SECURE is not used, so the user's own screenshots work. The OS decides when it takes the app-switcher snapshot, so none of this is proven on a device |
| MASVS-CODE-1 Up-to-date platform version | not met yet: Part 4 | Target API and minimum versions are checked by store-check in Part 4; the SDK 58 defaults apply until then |
| MASVS-CODE-2 Enforced updates | not applicable | No server to enforce from; updates come through the store |
| MASVS-CODE-3 Components without known vulnerabilities | partly | Exact versions and lockfile (T-SEC-020), no analytics or crash packages (T-SEC-021), workflows pinned (T-CI-001), Dependabot configured (T-CI-004). Audit, dependency review, CodeQL and mobsfscan are in the CI workflow and have not run. No SBOM yet: Part 4 (release) |
| MASVS-CODE-4 Validate and sanitise untrusted input | met for Part 1; not met yet: Part 2 | Names, zones, lot, level and dates are checked in the service and by database constraints (T-BLD-001, T-ZONE-001, T-PARK-010, T-DATE-003, T-DATE-004, T-DB-007, T-DB-011). SQL text: T-SEC-001. Routes: T-SEC-008. Images: Part 2 |
| MASVS-RESILIENCE-1 Platform integrity validation | not applicable | Not added on purpose (see "Not added") |
| MASVS-RESILIENCE-2 Anti-tampering | not applicable | Not added on purpose |
| MASVS-RESILIENCE-3 Anti-static analysis | not met | Release code is shrunk (T-SEC-019) but not obfuscated beyond that. Risk: low, the app holds no secrets and the source is public |
| MASVS-RESILIENCE-4 Anti-dynamic analysis | not applicable | Not added on purpose; release builds are not debuggable (the config removes the debuggable flag, T-SEC-018 checks the manifest) |
| MASVS-PRIVACY-1 Minimise data access | met | The app asks for no permission in Part 1 and the blocked list denies location, audio, broad storage, VIBRATE and WRITE_EXTERNAL_STORAGE (T-SEC-013, T-SEC-024). The APK check is an allow list (T-CI-007 to T-CI-009). Part 2 adds camera and WRITE_EXTERNAL_STORAGE limited to Android 12L and older (maxSdkVersion 32), see SPEC.md 6.1 |
| MASVS-PRIVACY-2 Prevent identification | met | No account or identifier in the data model, no analytics or ads packages (T-SEC-021), location permissions blocked (T-SEC-013) |
| MASVS-PRIVACY-3 Transparency about data | not met yet: Part 4 | The privacy policy page and store answers arrive in Part 4; the table below is the source |
| MASVS-PRIVACY-4 User control over data | met | Delete all my data (T-DATA-001 to T-DATA-004), delete a record (T-PARK-005, T-PARK-006), a building (T-BLD-010 to T-BLD-012), a zone (T-ZONE-009 to T-ZONE-011) |

## 3. Personal data

The developer receives no data. All of it stays on the phone, except the copy the phone's own backup may make to the user's Google or Apple account.

| Kind | Purpose | Retention | Deletion |
|---|---|---|---|
| Building name (and Home mark) | Say where the user parked | Until the user deletes the building (only possible when no parking uses it) | Delete the building, or Delete all my data |
| Zone name | Say where in a large building | Until the user deletes the zone | Delete the zone, or Delete all my data |
| Level, lot number, date | Find the car again | Until the user deletes the record (60 days after the date, once expiry ships in Part 3) | Delete the record, or Delete all my data |
| Photos (Part 2) | Remember the spot | 30 days after added, newest parking kept | Remove the photo, or Delete all my data. The gallery copy of a photo taken in the app is never touched |
| Level strength scores (Part 3) | Show the usual levels per building | Until 180 days after the last visit to that building | Delete the building, or Delete all my data |
| Copy in the phone's own backup | Restore after a phone change | Set by Google or Apple | Replaced by the phone's next backup after Delete all my data; the user can also delete backups in the phone's settings |

No location, contact, identifier, usage statistics or crash data is collected.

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
- Checks that need an emulator, Gradle or GitHub Actions run in CI and are not run in the sandbox.
- Moderate dependency findings, when they appear, are recorded here with a reason and a review date.
