# PROGRESS.md

Last verified: lint, typecheck, npm test (225 tests, 21 suites), traceability (90 requirements, 190 scenarios, 191 tests) and both expo exports pass. Update by replacing lines.

- Part 1 Records: done on branch part-1-records (database, buildings, parking, screens, Android and iOS config, lint rules, CI workflows, device check, Dependabot, APK permission script). Review in .kiro/specs/part-1-records/review.md. Second review fixes (Start again retry, sidecars, adapter tests, CI log) in D-30. Not merged or pushed.
- New app icon (K-1.13): tissue pack with a car on blue, dark, tinted, Android adaptive and monochrome, and splash, all from scripts/make-icons.mjs (docs/app-icon.md). Device check now updates the Android command-line tools before the emulator step so avdmanager can write hardware-properties.ini. Prebuild for Android and iOS contains the new icons and the #2563EB background. Device check status unknown until CI: the tools update step failed on its own version check (new latest reports 1.1.x), now compares before and after; the T-UI-002 CI timeout is fixed with a warm-up render.
- Part 2 Photos: not started.
- Part 3 Trends: not started.
- Part 4 Store: not started.
- Part 5 Backup: on request only, nothing built.

Blockers: none.
Not run in the sandbox: emulator, Gradle, Docker, GitHub Actions (so the CI workflows, the device check and the Maestro flow have never run; a script test checks the flow text against src). The app has not been run on a device or an emulator.
