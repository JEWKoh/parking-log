# Review of the Part 1 branch

Reviewed against main with the code-review-and-quality and security-and-hardening skills, tests first.

## Earlier facts
- 225 tests in 21 suites; traceability lists 90 requirements, 190 scenarios, 191 tests. No `skip` or `only`.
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

8. New app icon (K-1.13): six PNGs from scripts/make-icons.mjs, blue #2563EB backgrounds, docs/app-icon.md. Device check updates the Android command-line tools before the emulator step (avdmanager hardware-properties.ini fix). Checked locally: the six images by eye, `expo prebuild` for Android (mipmap foreground and monochrome webp, colors.xml, splash) and iOS (AppIcon light, dark, tinted). Review fixes (K-1.13.7..9): the step now fails when the tools are not updated, README says the fix is not yet confirmed, T-ICON-005 checks all `app.json` image paths. Not verified: the emulator tools fix, which can only be verified in CI (device check job); icon look on a real launcher.

9. CI run 52925628239 on 37ba9de (K-1.13.10, K-1.13.11). The `test` job timed out in T-UI-002: it is the first test in its file and pays the one-time lazy load of the screen (2857 ms locally with --no-cache, over 5 s on a loaded runner). A `beforeAll` warm-up render now pays it (T-UI-002 takes 44 ms); no assertion or timeout of a test changed. The device-check tools step failed in my own check: the update worked (`latest-2` was moved to `latest`), but the new `latest` is the Android CLI and reports `1.1.17205650`, so "version >= 19.0" was wrong. The version comparison is removed completely (K-1.13.14); the step keeps both installs, the move to `latest`, the avdmanager check, the PATH line, `sdkmanager --version` and `df`. Not verified: the next device-check run (the emulator action with the new `latest`, which has no avdmanager, relying on 19.0 on the PATH).

10. Third round (K-1.13.12..15): `testTimeout: 20000` in jest.config.js (first render also loads React Native; the warm-up stays); app-icon.test.ts decodes each PNG once and reads `image.data` by index (all checks kept); T-ICON-005 no longer holds the README status wording; the home header uses `surface`, `divider` and `text` in both modes (F-UI-10, T-UI-012..013, UIUX.md). Not verified: the device-check run after the comparison was removed, the emulator start, the Maestro flow and the screenshots (CI only).

11. CI run 52929904298 on 60b96e8 (K-1.13.16..17). The tools step and the emulator worked; the Maestro flow failed at `assertVisible "Levels"`. The Maestro hierarchy of the failed step shows the level sheet at "Open air" and B1 to B5, so the "Levels" heading and level 3 are below the first screen. The flow now asserts "Basement", scrolls to "3" and then taps it (T-CI-012 checks this). The flow name printed `${MODE}` because Maestro 2.14 does not substitute it in the name; the name is plain text (screenshot names do substitute, the artifact has `light-1-empty.png`). The "Failed to download package" warning was not examined further (the emulator started). I read the later steps against src (list row text, Edit/Delete/Set as Home buttons, delete-all dialog); no other mismatch found. Not verified: the later flow steps, dark mode, the PNG screenshots and the splash (the image viewer was denied for /tmp, only the hierarchy text was read), and the next device-check run.

12. Flow and workflow changes (K-1.13.19..22, NF-CI-10, NF-CI-11, T-CI-012, T-CI-019): the flow asserts "Open air" instead of "Basement", scrolls to "3" with `centerElement: true`, and confirms the delete dialog with `android:id/button1` (the form behind the dialog also has a "Delete" button). The emulator step has `profile: pixel_6` and the job sets `MAESTRO_CLI_NO_ANALYTICS: "1"`; no retry, no continue-on-error, still not required. The new tests failed before the change commit. Not verified: that `pixel_6` is accepted by avdmanager on the runner, and any run of the changed flow.
13. Device check run 52934755346 (K-1.13.23..26, NF-CI-11, T-CI-020): the light run failed at `assertVisible Parking` because a Pixel Launcher ANR dialog covered the app (the app itself ran). The emulator script now waits for boot, sets `hide_error_dialogs 1` and sends home before Maestro. Not yet confirmed in CI.

## Not run here
Gradle or APK build, the new MainActivity grep and tee steps, emulator or Maestro, app switcher on real devices, GitHub Actions. All lint, typecheck, jest, traceability and both `expo export` runs pass locally.

## Left for a later Part
- Sheet load errors, form state after delete all, `exported` on non-activities, Maestro checksum, `eslint .` on root JS files, plain `run` inside an open transaction.
- Date shape check still shares the date window message (only the first message differs).
