# Review of the Part 1 branch

Reviewed against main with the code-review-and-quality and security-and-hardening skills, tests first.

## Earlier facts
- 218 tests in 20 suites; traceability lists 88 requirements, 183 scenarios, 184 tests. No `skip` or `only`.
- Contract suites run the SQLite repository (node:sqlite) and the fake through the same cases.
- Mutation checks (UNIQUE name, `query_only`, zone rule) each failed tests; `query_only` has one test (T-DB-006).
- Earlier review: SECURITY.md "met" lines name real tests; `src/screens` listed in SPEC.md; CodeQL runs with `upload: never` (D-24).

## Findings of this review
1. Build: worklets, reanimated and gesture-handler pinned to Expo's versions (T-CI-005). Not verified: `./gradlew assembleRelease`, APK build.
2. Damaged copy: Delete all removes it, an existing copy is kept, Start again and Try again added (T-DATA-007..009, T-DB-016..023, D-27). Not verified: expo-sqlite file delete on a device.
   Second review (D-30, T-DB-024..029, T-CI-014..016): a failed Start again no longer lets Try again open the app with the copy on disk; sidecars are removed when the main file is missing; a partial copy is removed; the adapter is tested with a mocked expo-sqlite. Not verified: that a real device creates the main file on open, as the sidecar fix assumes.
   Not changed, with reasons in D-30: mobsf ignore of task hijacking rule 2 (mobsfscan still reports it on the prebuilt project) and the pull_request trigger of the device check (not required).
3. Open failure screen: shows Start again (damaged only, after confirmation) or Try again. Not verified: on an emulator.
4. App switcher: cover also inside open lists, Android 13 recents screenshot off, empty taskAffinity (T-SEC-025..027, D-28). Not verified: app switcher on real devices. mobsfscan still flags task hijacking, ignored in `.mobsf` (D-26).
5. Permissions: VIBRATE and WRITE_EXTERNAL_STORAGE removed, APK check is an allow list (T-SEC-024, T-CI-006..011). Not verified: apkanalyzer on a real APK, GitHub Actions.
6. Form and list details: all problems at once, level headings, capitals, Level 3A wording, home title, centred empty state (T-LEVEL-010..014, T-PARK-022..024, T-UI-008..011). Not verified: on a phone.
7. Maestro flow rewritten from the real screens, device check runs on pull requests, not required (T-CI-012, T-CI-013, D-29). Not verified: emulator or Maestro run, Actions run.
- Dependency review: after `npm ci` and `npm ls`, only the Expo versions of the three packages remain. The dependency-review job was not changed. Not verified: its run on GitHub.

## Not run here
Gradle or APK build, the new MainActivity grep and tee steps, emulator or Maestro, app switcher on real devices, GitHub Actions. All lint, typecheck, jest, traceability and both `expo export` runs pass locally.

## Left for a later Part
- Sheet load errors, form state after delete all, `exported` on non-activities, Maestro checksum, `eslint .` on root JS files, plain `run` inside an open transaction.
- Date shape check still shares the date window message (only the first message differs).
