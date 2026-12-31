# SECURITY.md

Parking Log is an offline app with no server, no account and no network use in release builds. This file lists what it protects, how, and what it does not do. It makes no claim of certification or audit, and no claim that the app is fully secure. Controls are marked "met" only with a named test or file. Status is confirmed when the listed tests pass (final check in the Part 1 wrap-up).

## Reporting a problem

Please report a vulnerability through GitHub private vulnerability reporting for this repository (Security tab, "Report a vulnerability"). Do not open a public issue for a security problem.

## 1. Threat model (updated each Part)

**Assets:** the records of where the user parked (building, zone, level, lot number, date), and from Part 2 the photos taken for them. These are personal data. Nothing else is held: no account, payment, location or secret.

**Actors and threats**

| Threat | Mitigation | Proof |
|---|---|---|
| Another app on the phone reads the database | Private app storage only, no content provider, no file sharing, only the launcher exported | NF-SEC-07, NF-SEC-08 |
| Someone with the unlocked phone looks at the app | Not defended. The phone's lock screen is the protection (see "Not added") | none |
| Data leaves the phone over the network | No network code, lint rule against network APIs, no INTERNET permission in release builds, CI inspects the APK | NF-SEC-05, NF-SEC-06, NF-CI-03 |
| Malicious text in a field (SQL text) | Bound parameters, constant SQL, lint rules, read connection with `query_only` | NF-SEC-01, NF-SEC-05, F-DB-04 |
| Malicious link that opens the app | Links open a tab at most and never change data or fill a form; route parameters are checked | NF-SEC-04 |
| Corrupt or hostile database content | Strict row parsers, STRICT tables, CHECK constraints, `quick_check` on open | F-DB-05, F-DB-06, F-DB-08 |
| Deleted data stays readable in the file | `secure_delete`, checkpoint after clean-up, tests search the file and the -wal file | NF-SEC-02 |
| Personal details leak through logs or errors | No logging of fields, no console in release, plain errors | NF-SEC-03, NF-SEC-10 |
| Vulnerable or hostile dependency | Exact versions, lockfile, `npm ci`, Dependabot, audit, dependency review, CodeQL, mobsfscan, SBOM | NF-SEC-09, NF-CI-01, NF-CI-04 |
| Hostile or oversized picked image (Part 2) | Decode and re-encode, size limit, reject on failure | not met yet: Part 2 |
| The phone's own backup holds an old copy | Backup is limited to the database folder; Delete all my data says the next backup replaces the copy | NF-SEC-07, F-DATA-01 |
| Debug or test builds used as a store build | Test APK is named `parking-log-test.apk` and published only as a CI artifact until Part 4 | SPEC.md section 12 |

**Out of scope:** a stolen and unlocked phone, a rooted or tampered phone, and a compromised operating system.

## 2. OWASP MASVS 2.1 checklist

Status words: met (with proof), not applicable (with reason), not met (with risk). "Not met yet: Part N" means a later Part adds the control. Test IDs are in `.kiro/specs/part-1-records/requirements.md`.

| Control | Status | Proof, reason or risk |
|---|---|---|
| MASVS-STORAGE-1 Secure storage of sensitive data | met | Database only in private app storage with iOS data protection Complete: NF-SEC-07, NF-SEC-08. No separate password (see "Not added") |
| MASVS-STORAGE-2 No leakage of sensitive data | met for Part 1; not met yet: Part 2 | Logs: NF-SEC-03; deleted text: NF-SEC-02; neutral cover: NF-SEC-10. Photo temporary files: Part 2 |
| MASVS-CRYPTO-1 Strong cryptography | not applicable | The app has no cryptography of its own; the phone encrypts storage. UUIDs come from platform crypto (D-06) |
| MASVS-CRYPTO-2 Key management | not applicable | The app holds no keys |
| MASVS-AUTH-1 Authentication protocols | not applicable | No account, no server |
| MASVS-AUTH-2 Local authentication | not applicable | No app lock by design (see "Not added") |
| MASVS-AUTH-3 Step-up authentication | not applicable | No sensitive operation behind a second factor; deleting data asks for a confirmation only |
| MASVS-NETWORK-1 Secure network traffic | met | No network code (NF-SEC-05), no INTERNET permission in release (NF-SEC-06), cleartext off (NF-SEC-08), APK check (NF-CI-03) |
| MASVS-NETWORK-2 Identity pinning | not applicable | The app makes no network connection |
| MASVS-PLATFORM-1 Secure IPC | met | Only the launcher is exported, links open a tab and nothing else: NF-SEC-04, NF-SEC-08 |
| MASVS-PLATFORM-2 Secure WebView use | not applicable | No WebView; none may be added |
| MASVS-PLATFORM-3 Secure UI | met | Neutral cover when inactive (NF-SEC-10, best effort), plain errors (NF-SEC-10). Limit: the OS decides the snapshot timing |
| MASVS-CODE-1 Up-to-date platform version | not met yet: Part 4 | Target API and minimum versions are checked by store-check in Part 4; the SDK 58 defaults apply until then |
| MASVS-CODE-2 Enforced updates | not applicable | No server to enforce from; updates come through the store |
| MASVS-CODE-3 Components without known vulnerabilities | met for Part 1 | Exact versions and lockfile (NF-SEC-09), Dependabot (NF-CI-04), audit, dependency review and SBOM in CI (NF-CI-01). The CI results are checked on GitHub, not in the sandbox |
| MASVS-CODE-4 Validate and sanitise untrusted input | met | Service checks and database constraints: F-BLD-01, F-ZONE-01, F-PARK-05, F-DATE-02, F-DATE-03, F-DB-05, F-DB-08; SQL text: NF-SEC-01; routes: NF-SEC-04. Images: not met yet: Part 2 |
| MASVS-RESILIENCE-1 Platform integrity validation | not applicable | Not added on purpose (see "Not added") |
| MASVS-RESILIENCE-2 Anti-tampering | not applicable | Not added on purpose |
| MASVS-RESILIENCE-3 Anti-static analysis | not met | Release code is shrunk (NF-SEC-08) but not obfuscated beyond that. Risk: low, the app holds no secrets and the source is public |
| MASVS-RESILIENCE-4 Anti-dynamic analysis | not applicable | Not added on purpose; release builds are not debuggable (NF-SEC-08) |
| MASVS-PRIVACY-1 Minimise data access | met | Camera and gallery permissions only from Part 2; the blocked list denies location, audio and broad storage: NF-SEC-06 |
| MASVS-PRIVACY-2 Prevent identification | met | No account, no identifier, no analytics (NF-SEC-09), no location |
| MASVS-PRIVACY-3 Transparency about data | not met yet: Part 4 | The privacy policy page and store answers arrive in Part 4; the table below is the source |
| MASVS-PRIVACY-4 User control over data | met | Delete all my data (F-DATA-01), delete of single records, buildings and zones (F-PARK-03, F-BLD-04, F-ZONE-04) |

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

- The neutral cover for the app switcher is best effort (NF-SEC-10).
- NOCASE name matching treats non-ASCII capitals as different letters (D-16).
- Checks that need an emulator, Gradle or GitHub Actions run in CI and are not run in the sandbox.
- Moderate dependency findings, when they appear, are recorded here with a reason and a review date.
