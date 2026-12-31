# Release test runbook

Nine checks before a store release (SPEC 13). They need an emulator or a phone, so none could be run where Part 4 was written. Each row says "run" or "not run". Write a result only when you ran the check, with the date and the build (version name and number). A row marked "not run" has no measured number.

| # | Check | Status | Result |
|---|---|---|---|
| 1 | No crash on the oldest supported Android, on Android 16 and on the newest stable | not run | Not measured |
| 2 | Backup and restore on an emulator (`adb shell bmgr`) | not run | Not measured |
| 3 | Upgrade from the previous build with records and photos | not run | Not measured |
| 4 | 600 records and 300 photos on a small emulator, with measured start time and scroll behaviour | not run | Not measured |
| 5 | Screen reader pass (TalkBack and VoiceOver) | not run | Not measured |
| 6 | Largest system text size | not run | Not measured |
| 7 | Dark mode | not run | Not measured |
| 8 | Camera permission refused | not run | Not measured |
| 9 | Full storage on photo save and on database write | not run | Not measured |

## How to run each check

Use the signed release `.apk` from `Store release` (or `parking-log-store-check.apk` from the PR check), because that is the shrunk build the store gets.

1. Oldest supported Android: create an emulator for the app's minimum SDK (`minSdkVersion` in the prebuilt `android/` folder), one for Android 16 (API 36) and one for the newest image. Install, open, add a parking with a photo, open Trends, delete all. Watch `adb logcat *:E` for crashes.
2. Backup and restore: `adb shell bmgr enable true`, `adb shell bmgr backupnow io.github.jewkoh.parkinglog`, `adb uninstall`, `adb install`, then `adb shell bmgr restore <token>` (`adb shell bmgr list transports` and `adb shell dumpsys backup` show the token). Check that the records are back and that the missing photos cause no error. Photos are not in the cloud backup on purpose. On an iPhone they are.
3. Upgrade: install the previous release build, add records and photos, then `adb install -r` the new build. The data must survive and the migrations must run.
4. Volume: add 600 records and 300 photos (a debug build script or repeated use), on a small emulator (for example 2 GB RAM). Record the cold start time (`adb shell am start -W`), whether lists scroll without a stall, and the free storage used. Write the numbers you measured.
5. Screen reader: turn on TalkBack, go through add, list, Trends and building list. Every button needs a name. On an iPhone, use VoiceOver (the iOS app has not been run on a device).
6. Largest text: set the system font size to the largest, and the display size to the largest. No text may be cut off and no button may be hidden.
7. Dark mode: `adb shell cmd uimode night yes`. The device check already takes dark screenshots; also check the sheets and the policy page.
8. No camera permission: deny it, tap Take photo. The app must say so and stay usable.
9. Full storage: fill the emulator storage (`adb shell fallocate -l <size> /sdcard/fill`), then save a parking with a photo. The app must show an error and keep the old data.
