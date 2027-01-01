# Known limitations

- A record is a note you made. The app cannot tell whether a spot is allowed, and a record or its photos are not proof of anything.
- The app is not in a store. Store texts, the privacy policy page and the release workflows exist, but `store-release` has not run. The release steps are in [STORE-CHECKLIST.md](../STORE-CHECKLIST.md).
- Android is the main target. iOS is built in CI (simulator build in `store-check`, run 53017290509) but is not released and has not been run on a device. The iOS signing steps of the release workflow have never run.
- The app has not been tried on a phone, and the splash screen is not confirmed on a device. The device check (run 53017290462 on 8ca65a6, and run 52939199510 on 542bdf6 before it) runs the app on an Android emulator (profile `Nexus 4`, API 34) and passed the Maestro flow in light and dark mode. It runs on pull requests and is not a required check. The emulator commands are in `scripts/device-check.sh`.
- The automated checks run in Node. Eight user journeys and eight technical flows also run on an Android emulator ([TESTING.md](TESTING.md)). Taking a photo with the camera and the copy in the gallery are tested with stand-ins only.
- `store-check` ran in CI: the package check passed on a real `.apk` and `.aab`, and the iOS simulator build passed. The release checks in `docs/release-tests.md` say which checks were run. The screen reader, full storage and the oldest Android are not run.
- There are no store screenshots.
- The privacy policy page is live at https://jewkoh.github.io/parking-log/privacy/ (`pages` run 53062176412). Nothing else is hosted.
- Records and photos are deleted automatically (60 and 30 days). The level scores of deleted records stay for up to 180 days after the last visit to the building, then they go too.
- Names are matched ignoring case for the letters A to Z only, so "É" and "é" count as different names.
- The phone's own backup may hold an older copy of your records. "Delete all my data" does not reach it, and the phone's next backup replaces it.
- If the saved data is damaged, the app says so and keeps a copy of the file. The copy is made on a best-effort basis and an existing copy is never replaced. "Start again" removes the damaged file and the copy after a confirmation. "Delete all my data" also removes the copy.
