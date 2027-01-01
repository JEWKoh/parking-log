# Parking Log

<img src="assets/icon.png" width="96" alt="Parking Log icon: a car on a yellow tissue pack">

The icon is a tissue pack because in Singapore that is how you "chope" (save) a spot. See [docs/app-icon.md](docs/app-icon.md).

A phone app that remembers where you parked: building, zone, level, lot number, date and up to three photos, and which levels you use most in each building. It works offline and keeps everything on the phone. The app is not on a store yet. The store texts, the privacy policy page and the release workflows are ready; the owner steps are in [STORE-CHECKLIST.md](STORE-CHECKLIST.md).

## Features

- Add, edit and delete a parking record.
- Choose a building from your own list. Mark one building as Home for a quick pick.
- Optional zones inside a building. A building with zones needs a zone on each record.
- Level list with levels you used before at that building first, then Open air, B1 to B5, 1 to 21 (with a split A or B) and Other.
- Date with previous-day and next-day buttons. A record can be up to 60 days back, never in the future.
- The list is grouped by month, newest first. It ends with the line "Records are kept for 60 days."
- Records older than 60 days are deleted when the app opens, with their photos. Your most recent parking is always kept.
- Trends tab with a switch between 4 and 8 weeks: total parkings, different buildings, a bar chart per week, your most used buildings, and a card per building with the three levels you use most. Each level shows five dots for how strong the habit is and an arrow for whether you use it more, less or the same as before.
- On the form, after you choose a building, up to three buttons offer its usual levels (for example "Green Zone, B2"). A tap fills zone and level. Nothing is filled without a tap, and a lot number is never suggested.
- Up to three photos per record: take one with the camera or choose from your photo library. A photo you take is also saved to your gallery. Photos are kept in the app for 30 days, except those of your most recent parking; removing one never touches your gallery.
- "Delete all my data" at the bottom of the building list. It also removes every photo the app keeps and the remembered level scores.
- Light and dark theme that follow the phone. Text grows with the system text size.
- Works in landscape, in split screen and on tablets (content is at most 640 dp wide). The back gesture asks "Discard changes?" when a form has unsaved changes.
- The end of the building list has a small "Privacy policy" line that opens the policy page in the browser.

There are no accounts, no ads, no analytics and no network use in release builds. The charts are plain views, with no chart library.

## Technology

Expo SDK 58, React Native, TypeScript (strict) and Expo Router. Data is kept in SQLite through `expo-sqlite`. Photos use `expo-image-picker`, `expo-image-manipulator`, `expo-file-system` and `expo-media-library` (save only). Tests use Jest with `jest-expo` and Testing Library; the SQL tests run the real SQL on `node:sqlite`.

## How it fits together

- `src/app` holds the routes. Each route wraps a screen from `src/screens`.
- `src/features/buildings`, `src/features/parking` and `src/features/photos` hold the rules, the services and two repositories each: one on SQLite and one in memory. Both repositories pass the same test suite. The photo files have a file store and an in-memory store with one test suite too.
- `src/features/trends` holds the scoring rules and the Trends service. It reads through a read-only interface and cannot write. Level scores of expired records are kept per building for 180 days after the last visit; the scores of the records you still have are worked out when you look and never saved.
- Only `src/features/photos/adapters.ts` imports the camera, picker, image and file packages. A lint rule enforces this.
- `src/shared` holds the database layer, the clock, the id generator, the theme and the common components.
- A feature is used only through its `index.ts`. A lint rule enforces this.
- There are two database connections. Repositories write on one. Lists read on a second connection that cannot write.

## Install

You need Node 22 or newer.

```
npm ci
```

## Run

```
npx expo start
```

Metro starts. To run the app, make a development build with `PARKING_LOG_DEV_BUILD=1 npx expo run:android` (needs the Android SDK and a device or emulator).

## Configure

| Variable | Meaning |
|---|---|
| `PARKING_LOG_DEV_BUILD` | Set to `1` for a local development build. The Android `INTERNET` permission is kept, because Metro needs it. Every other build blocks it. |
| `STORE_BUILD_NUMBER` | Whole number from 1 to 2100000000 for the Android version code and the iOS build number. Default 1. CI uses the run number (`store-release` also adds the run attempt). The version name is the `version` in `package.json`. |

## Test

```
npm run lint
npm run typecheck
npm test
npm run traceability
```

`npm run traceability` checks that each requirement has a scenario and a test.

## Security

- No network code. A lint rule rejects `fetch`, `XMLHttpRequest` and `WebSocket` in `src`.
- Every SQL statement is constant text with bound values. Tables are `STRICT` and have `CHECK` rules.
- Deleted text is overwritten (`secure_delete`) and the write-ahead log file is truncated. Tests search the database files for it.
- Android: only the launcher screen is exported, cleartext traffic is off, and cloud backup includes only the database folder. A list of permissions is blocked.
- Permissions: only the camera, and on Android 12L and older the storage write needed to save a taken photo to the gallery. The app never reads your gallery; choosing a photo uses the system picker.
- Photos are re-encoded at 1600 px at most and stripped of metadata such as GPS. They are stored in the app's own folder under generated names.
- iOS: data protection class Complete. The app logs nothing from your records.

[SECURITY.md](SECURITY.md) has the threat model and the list of controls. This is not a certification or an audit.

## Project structure

```
src/app            routes (Expo Router)
src/screens        screens used by the routes
src/features       buildings, parking, photos and trends: rules, repositories, services
src/shared         database, theme, components, clock, ids
plugins            Android config plugin (backup rules, manifest settings)
eslint-rules       project lint rules
tests              Jest tests and helpers
scripts            repository checks, package check and icon generator
docs               app icon notes, privacy policy page, release test runbook
store              store listing text, data answers, store icons, screenshots notes
SPEC.md UIUX.md DECISIONS.md SECURITY.md   design documents
```

## Limits

- A record is a note you made. The app cannot tell whether a spot is allowed, and a record or its photos are not proof of anything.
- Android is the main target. iOS is bundled in CI but is not released and has not been tested on a device. The iOS signing steps of the release workflow have never run.
- The automated checks run in Node. The device check in CI runs the app on an Android emulator; the app has not been tried on a phone, and the splash screen is not confirmed on a device.
- The GitHub Actions workflows (`.github/workflows`) and the Maestro flow (`.maestro`) run on GitHub. The device check (run 52939199510 on 542bdf6) built the APK, started an Android emulator (profile `Nexus 4`, API 34) and passed the Maestro flow in light and dark mode; screenshots and logs are in its artifact. It also runs on pull requests, not as a required check. The emulator commands are in `scripts/device-check.sh`.
- `store-check` ran in CI: the package check passed on a real `.apk` and `.aab`, and the iOS simulator build passed. `store-release` and `pages` have not run. The release checks in `docs/release-tests.md` are all marked not run, and there are no store screenshots yet.
- Records and photos are deleted automatically (60 and 30 days). The level scores of deleted records stay for up to 180 days after the last visit to the building, then they go too.
- Photos, the Trends tab, the form buttons and the 60-day clean-up are tested in Node with stand-ins only. They have not been tried on a phone or emulator, and the Maestro flow cannot check the camera, the clean-up or the form buttons.
- Names are matched ignoring case for the letters A to Z only, so "É" and "é" count as different names.
- The phone's own backup may hold an older copy of your records. "Delete all my data" does not reach it, and the phone's next backup replaces it.
- If the saved data is damaged, the app says so and keeps a copy of the file. The copy is made on a best-effort basis and an existing copy is never replaced. "Start again" removes the damaged file and the copy after a confirmation. "Delete all my data" also removes the copy.

## Licence

MIT. See [LICENSE](LICENSE).
