# PROGRESS.md

Last verified: lint, typecheck, npm test (236 tests, 21 suites), traceability (91 requirements, 195 scenarios, 199 tests) pass. Update by replacing lines.

- Part 1 Records: done on branch part-1-records (database, buildings, parking, screens, Android and iOS config, lint rules, CI workflows, device check, Dependabot, APK permission script). Review in .kiro/specs/part-1-records/review.md. Second review fixes (Start again retry, sidecars, adapter tests, CI log) in D-30. Not merged or pushed.
- New app icon (K-1.13): tissue pack with a car on blue, dark, tinted, Android adaptive and monochrome, and splash, all from scripts/make-icons.mjs (docs/app-icon.md). Device check now updates the Android command-line tools before the emulator step so avdmanager can write hardware-properties.ini. Prebuild for Android and iOS contains the new icons and the #2563EB background. Header colours follow the colour mode (F-UI-10). Jest testTimeout is 20 s and the icon test decodes each PNG once. The tools step no longer compares any sdkmanager version. Device check status: in CI run 52929904298 the tools step and the emulator worked and the Maestro flow ran 17 steps, then failed at the "Levels" heading, which is below the first screen of the level sheet. The flow now scrolls to level 3 and its name is plain text. K-1.13.19..22: the flow also asserts "Open air", centers "3" in the scroll and confirms the delete dialog by `android:id/button1`; the emulator step uses profile `pixel_6` and the job sets MAESTRO_CLI_NO_ANALYTICS. No device-check run has been seen since, so the flow is not known to pass and the `pixel_6` name is not checked against avdmanager.
- Part 2 Photos: not started.
- Part 3 Trends: not started.
- Part 4 Store: not started.
- Part 5 Backup: on request only, nothing built.

Device check run 52934755346: a Pixel Launcher ANR dialog covered the app in the light run. The app had started and rendered (no crash in logcat). The emulator commands are now in scripts/device-check.sh (profile Nexus 4, hide_error_dialogs, first start check, device logs uploaded) and the flow waits 90 s for the first screen (K-1.13.27..30, D-32). Device check run 52939199510 on 542bdf6 passed: first start 1392 ms, Maestro flow passed in light (1m 24s) and dark (1m 12s), 7 screenshots per mode reviewed (no cut-off text). The splash is in no screenshot, so it is not confirmed on a device (K-1.13.31).

Blockers: none.
Not run in the sandbox: emulator, Gradle, Docker, GitHub Actions (the device check ran on GitHub: emulator and Maestro flow passed, run 52939199510). The app has not been tried on a phone.
