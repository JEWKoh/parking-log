# Google Play data safety answers

The developer collects no data and shares no data.

Source of the answers: the code (no network call, the INTERNET permission is blocked in `app.config.ts`, so no package can reach the network on Android) and the dependency list below. A test (T-STORE-030, T-STORE-031) checks this file against the app config and `package.json`.

## Form answers

| Question | Answer |
|---|---|
| Does the app collect or share any of the required user data types? | No |
| Is all of the user data encrypted in transit? | Not applicable, nothing is sent |
| Do you provide a way for users to request that their data is deleted? | Yes: "Delete all my data" in the app. Nothing is held by the developer |
| Data types collected | None |
| Data types shared | None |
| Ads | None |

## Things to explain

- The phone's own backup: Android Auto Backup and phone-to-phone transfer can copy the app's database folder (the records) to the user's Google account. Photos are not in the cloud backup; they move only in a phone-to-phone transfer. That is done by Android under the user's settings, not by the developer, and the developer cannot read it. Confirm in Play Console how it wants this described.
- Camera: used when the user taps Take photo. Photos stay in the app and in the gallery.
- Gallery save: a photo taken in the app is added to the gallery (`android.permission.WRITE_EXTERNAL_STORAGE`, Android 12L and older only). The app never reads, lists or deletes gallery photos.
- Permissions the app config asks for: `android.permission.CAMERA` and `android.permission.WRITE_EXTERNAL_STORAGE` (up to SDK 32). No others.
- The privacy policy link (`https://jewkoh.github.io/parking-log/privacy/`) opens the phone's browser. The browser makes the request, not the app.

## Dependencies

Each runtime dependency of `package.json`, checked on the day of Part 4 (D-50). None is known to send data. The app's own code makes no network call (a lint rule forbids it), the INTERNET permission is blocked on Android, and the iOS privacy manifests were read from `node_modules`. The packages were not read line by line, and on iOS nothing blocks network use at the system level.

| Package | Used for | Sends data |
|---|---|---|
| `expo` | App runtime and config | None known |
| `expo-build-properties` | Build setting only, not in the app | None known |
| `expo-constants` | Reads the app's own config | None known |
| `expo-crypto` | Random ids on the phone | None known |
| `expo-file-system` | Photo files in the app folder | None known |
| `expo-image-manipulator` | Shrinks a photo on the phone | None known |
| `expo-image-picker` | Camera and system photo picker | None known |
| `expo-linking` | Deep link scheme of the app (the policy line uses React Native's `Linking`) | None known |
| `expo-media-library` | Saves a taken photo to the gallery, write only | None known |
| `expo-router` | Screens and navigation | None known |
| `expo-splash-screen` | Splash screen | None known |
| `expo-sqlite` | The local database | None known |
| `expo-status-bar` | Status bar colour | None known |
| `expo-system-ui` | System bar colours | None known |
| `react` | UI library | None known |
| `react-native` | App framework | None known |
| `react-native-gesture-handler` | Touch handling | None known |
| `react-native-reanimated` | Animation | None known |
| `react-native-safe-area-context` | Screen insets | None known |
| `react-native-screens` | Native screens | None known |
| `react-native-worklets` | Animation runtime | None known |
