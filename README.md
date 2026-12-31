# Parking Log

<img src="assets/icon.png" width="96" alt="Parking Log icon: a car on a yellow tissue pack">

The icon is a tissue pack because in Singapore that is how you "chope" (save) a spot. See [docs/app-icon.md](docs/app-icon.md).

A phone app that remembers where you parked: building, zone, level, lot number and date. It works offline and keeps everything on the phone.

There is no release or store listing yet.

## Features

- Add, edit and delete a parking record.
- Choose a building from your own list. Mark one building as Home for a quick pick.
- Optional zones inside a building. A building with zones needs a zone on each record.
- Level list with levels you used before at that building first, then Open air, B1 to B5, 1 to 21 (with a split A or B) and Other.
- Date with previous-day and next-day buttons. A record can be up to 60 days back and never in the future.
- The list is grouped by month, newest first.
- "Delete all my data" at the bottom of the building list.
- Light and dark theme that follow the phone. Text grows with the system text size.

There are no accounts, no ads, no analytics and no network use in release builds. The app has no photos or charts yet.

## Technology

Expo SDK 58, React Native, TypeScript (strict) and Expo Router. Data is kept in SQLite through `expo-sqlite`. Tests use Jest with `jest-expo` and Testing Library; the SQL tests run the real SQL on `node:sqlite`.

## How it fits together

- `src/app` holds the routes. Each route wraps a screen from `src/screens`.
- `src/features/buildings` and `src/features/parking` hold the rules, the services and two repositories each: one on SQLite and one in memory. Both repositories pass the same test suite.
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

This starts the Metro bundler. To run the app, make a development build with `PARKING_LOG_DEV_BUILD=1 npx expo run:android` (needs the Android SDK and a device or emulator).

## Configure

| Variable | Meaning |
|---|---|
| `PARKING_LOG_DEV_BUILD` | Set to `1` for a local development build. The Android `INTERNET` permission is kept, because Metro needs it. Every other build blocks it. |

## Test

```
npm run lint
npm run typecheck
npm test
npm run traceability
```

`npm run traceability` checks that each requirement in the specification has a scenario and a test.

## Security

- No network code. A lint rule rejects `fetch`, `XMLHttpRequest` and `WebSocket` in `src`.
- Every SQL statement is constant text with bound values. Tables are `STRICT` and have `CHECK` rules.
- Deleted text is overwritten (`secure_delete`) and the write-ahead log file is truncated. Tests search the database files for it.
- Android: only the launcher screen is exported, cleartext traffic is off, and cloud backup includes only the database folder. A list of permissions is blocked.
- iOS: data protection class Complete.
- The app logs nothing from your records.

[SECURITY.md](SECURITY.md) has the threat model and the list of controls. This is not a certification or an audit.

## Project structure

```
src/app            routes (Expo Router)
src/screens        screens used by the routes
src/features       buildings and parking: rules, repositories, services
src/shared         database, theme, components, clock, ids
plugins            Android config plugin (backup rules, manifest settings)
eslint-rules       project lint rules
tests              Jest tests and helpers
scripts            repository checks and icon generator
docs               app icon notes
SPEC.md UIUX.md DECISIONS.md SECURITY.md   design documents
```

## Limits

- A record is a note you made. The app cannot tell whether a spot is allowed, and a record is not proof of anything.
- Android is the main target. iOS is bundled in CI but is not released and has not been tested on a device.
- The automated checks run in Node. The app has not been run on an emulator or a phone as part of them.
- The GitHub Actions workflows (`.github/workflows`) and the Maestro flow (`.maestro`) have run on GitHub. The device check built the APK, but it failed when creating the emulator (`hardware-properties.ini`). This branch makes the device check update the Android command-line tools first; whether that fixes the emulator is not yet confirmed. The Maestro flow got through its first part in CI; its last result is in `.kiro/specs/part-1-records/review.md`. Run 52934755346 failed because a "Pixel Launcher isn't responding" dialog from Android covered the app, which had started and rendered (no crash in the device log). This branch changes the flow (level sheet scroll, delete dialog button, a 90 s first wait), the emulator profile (`Nexus 4`) and moves the emulator commands into `scripts/device-check.sh`, which also saves the device log (`first-start`, `light`, `dark`) into the uploaded screenshots artifact. No run after these changes has been seen, so none of this is confirmed in CI. The device check also runs on pull requests, as a check that is not required.
- Records are not deleted automatically yet.
- Names are matched ignoring case for the letters A to Z only, so "É" and "é" count as different names.
- The phone's own backup may hold an older copy of your records. "Delete all my data" does not reach it, and the phone's next backup replaces it.
- If the saved data is damaged, the app says so and keeps a copy of the file. The copy is made on a best-effort basis and an existing copy is never replaced. "Start again" removes the damaged file and the copy after a confirmation. "Delete all my data" also removes the copy.

## Licence

MIT. See [LICENSE](LICENSE).
