# Run locally

You need Node 22 or newer.

```
npm ci
npx expo start
```

Metro starts. To run the app, make a development build with `PARKING_LOG_DEV_BUILD=1 npx expo run:android` (needs the Android SDK and a device or emulator).

## Configuration

| Variable | Meaning |
|---|---|
| `PARKING_LOG_DEV_BUILD` | Set to `1` for a local development build. The Android `INTERNET` permission is kept, because Metro needs it. Every other build blocks it. Default: unset. |
| `STORE_BUILD_NUMBER` | Whole number from 1 to 2100000000 for the Android version code and the iOS build number. Default 1. CI uses the run number (`store-release` also adds the run attempt). The version name is the `version` in `package.json`. |

## Checks

```
npm run lint
npm run typecheck
npm test
npm run traceability
```

`npm run traceability` checks that each requirement has a scenario and a test. More in [TESTING.md](TESTING.md).
