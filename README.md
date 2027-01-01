# parking-log

<img src="assets/icon.png" width="96" alt="Parking Log icon: a car on a yellow tissue pack">

An offline phone app that remembers where you parked: building, zone, level, lot number, date and up to three photos.
The icon is a tissue pack because in Singapore that is how you "chope" (save) a spot; see [docs/app-icon.md](docs/app-icon.md).

**Status:** The app is built: buildings, parking records, photos and the Trends tab. It is not in a store and has not been tried on a phone. The latest CI run on main passed ([run 53062176359](https://github.com/JEWKoh/parking-log/actions/runs/53062176359)).

## Contents
[About](#about) · [Features](#features) · [Tech stack](#tech-stack) · [Project structure](#project-structure) · [Getting started](#getting-started) · [Tests and proof](#tests-and-proof) · [Security](#security) · [Known limitations](#known-limitations) · [License](#license) · [Author](#author)

## About
You keep a list of your own buildings, with optional zones, and log each parking with a level, a lot number and photos. A Trends tab shows which levels you use most in each building. Everything stays on the phone: there are no accounts, no ads, no analytics and no network use in release builds. Records are deleted after 60 days and photos after 30.

## Features
- Add, edit and delete records; choose a building from your own list and mark one as Home.
- Level list that puts the levels you used before at that building first.
- List grouped by month; record dates up to 60 days back.
- Trends tab over 4 or 8 weeks, with the levels you use most per building.
- Up to three photos per record, from the camera or the photo library.
- "Delete all my data", light and dark theme, landscape and tablets.
- Full list: [docs/FEATURES.md](docs/FEATURES.md).

## Tech stack
- App: Expo 58.1.5, React Native 0.88.2, React 19.3.0, TypeScript 6.0.3 (strict), expo-router 58.1.2
- Data: SQLite through expo-sqlite 58.0.20
- Photos: expo-image-picker, expo-image-manipulator, expo-file-system, expo-media-library (save only)
- Tests: jest 29.7.0, jest-expo 58.0.18, @testing-library/react-native 14.2.0, Maestro (`.maestro`)
- CI: GitHub Actions (CI, Device check, Store check, Store release, Pages), Node 24

## Project structure
```
src/app        routes (Expo Router)
src/screens    screens used by the routes
src/features   buildings, parking, photos, trends
src/shared     database, theme, components, clock, ids
plugins, eslint-rules   Android config plugin, project lint rules
tests          Jest tests and helpers
scripts        repository checks, package check, icon generator
docs           detail documents, privacy policy page
store          store listing text and icons
.maestro       end-to-end flows
```
How the parts fit together: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Getting started
You need Node 22 or newer (more in [docs/RUN-LOCALLY.md](docs/RUN-LOCALLY.md)).
```bash
npm ci
npx expo start                                  # start Metro
PARKING_LOG_DEV_BUILD=1 npx expo run:android    # development build (Android SDK and a device or emulator)
npm run lint && npm run typecheck && npm test && npm run traceability
```

### Configuration
| Name | Used for | Default |
|---|---|---|
| `PARKING_LOG_DEV_BUILD` | `1` keeps the Android `INTERNET` permission for Metro | unset |
| `STORE_BUILD_NUMBER` | Android version code and iOS build number | 1 |

## Tests and proof
| Kind | Command | What it shows |
|---|---|---|
| Unit and SQL | `npm test` | 574 tests in 60 suites; the SQL runs on `node:sqlite` |
| Lint rules | `npm run lint` | no network code, photo packages only in one file |
| Types | `npm run typecheck` | strict TypeScript |
| Traceability | `npm run traceability` | each requirement has a scenario and a test |
| Lifecycle, licences | `npm run lifecycle`, `npm run licences` | no stage of the work is left out; every package licence is allowed |
| End to end | Device check workflow | 8 user journeys and 8 technical flows on an Android emulator; runs in CI only |
| Package check | Store check workflow | the `.apk` and `.aab` pass the package rules in CI |

Latest CI run on main: [run 53062176359](https://github.com/JEWKoh/parking-log/actions/runs/53062176359). Details: [docs/TESTING.md](docs/TESTING.md).

## Security
- No network code: a lint rule rejects `fetch`, `XMLHttpRequest` and `WebSocket` in `src`.
- Every SQL statement is constant text with bound values, in `STRICT` tables.
- Deleted text is overwritten (`secure_delete`); tests search the database files for it.
- Android exports only the launcher screen, turns cleartext off and backs up only the database folder.
- Permissions: the camera, and on Android 12L and older a storage write to save a taken photo. The app never reads your gallery.
- Photos are re-encoded at 1600 px at most, stripped of metadata such as GPS, and stored under generated names. Threat model: [SECURITY.md](SECURITY.md).

## Known limitations
- The app cannot tell whether a spot is legal, and a record or its photos prove nothing.
- It is not in a store; the only hosted page is the [privacy policy](https://jewkoh.github.io/parking-log/privacy/).
- iOS is built in CI but was not run on a device.
- It has not been tried on a real phone, only on an emulator in CI.
- Taking a photo with the camera is tested with stand-ins only.
- There are no store screenshots.
- All limits: [docs/LIMITATIONS.md](docs/LIMITATIONS.md).

## License
MIT, see [LICENSE](LICENSE). Except [FRAMEWORK.md](FRAMEWORK.md): all rights reserved.

## Author
Built by [JEWKoh](https://github.com/JEWKoh).
