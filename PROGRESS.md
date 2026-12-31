# PROGRESS.md

Last verified: lint, typecheck, npm test (227 tests, 21 suites), traceability (91 requirements, 192 scenarios, 193 tests) and both expo exports pass. Update by replacing lines.

- Part 1 Records: done on branch part-1-records (database, buildings, parking, screens, Android and iOS config, lint rules, CI workflows, device check, Dependabot, APK permission script). Review in .kiro/specs/part-1-records/review.md. Second review fixes (Start again retry, sidecars, adapter tests, CI log) in D-30. Not merged or pushed.
- New app icon (K-1.13): tissue pack with a car on blue, dark, tinted, Android adaptive and monochrome, and splash, all from scripts/make-icons.mjs (docs/app-icon.md). Device check now updates the Android command-line tools before the emulator step so avdmanager can write hardware-properties.ini. Prebuild for Android and iOS contains the new icons and the #2563EB background. Header colours follow the colour mode (F-UI-10). Jest testTimeout is 20 s and the icon test decodes each PNG once. The tools step no longer compares any sdkmanager version. Device check status: the emulator and the Maestro flow have not yet passed; the run after this change is the first check.
- Part 2 Photos: not started.
- Part 3 Trends: not started.
- Part 4 Store: not started.
- Part 5 Backup: on request only, nothing built.

Blockers: none.
Not run in the sandbox: emulator, Gradle, Docker, GitHub Actions (the device check has run on GitHub but has not yet passed; the Maestro flow has not run to the end; a script test checks the flow text against src). The app has not been run on a device or an emulator.
