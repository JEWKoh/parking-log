# DECISIONS.md

Each entry has three lines: what was decided, the options, and why it won (order: security, correctness, smaller change, lower cost, simplicity). Part 4 adds the dated store-rule links here.

### D-01: No server
- Decided: one app with a local store and no server.
- Options: local only; a small backup service.
- Why: the app works offline and a server would add accounts, network permission and data collection (security, smaller change).

### D-02: expo-sqlite for storage
- Decided: `expo-sqlite` 58.0.20, opened only in `src/shared/db`.
- Options: expo-sqlite; AsyncStorage; a file of JSON.
- Why: real constraints (STRICT, foreign keys, unique indexes, transactions) enforce the rules in the database, and it ships with Expo (correctness, security).

### D-03: node:sqlite for SQL tests
- Decided: tests run the real SQL on `node:sqlite` behind the same small `Database` interface.
- Options: node:sqlite; mocked SQL; a WASM SQLite package.
- Why: Node 22 or newer includes it, so real SQL runs with no new dependency and the same file format can be searched for deleted text (correctness, smaller change).

### D-04: No chart, date or state library
- Decided: charts use plain views, dates use small pure functions, state uses React hooks and context.
- Options: a chart library; a date library; a state library; none.
- Why: the app needs two bar rows and a few date sums, and each library adds supply-chain risk and size (security, smaller change).

### D-05: No icon package
- Decided: the few icons are small shared components drawn with plain views.
- Options: an icon package; emoji; drawn views.
- Why: about eight shapes do not justify a dependency, and emoji vary by phone and read badly to screen readers (security, simplicity).

### D-06: expo-crypto for UUIDs
- Decided: `expo-crypto` 58.0.9 (the version SDK 58 lists), used only in `src/shared/id.ts` behind the injected `IdGenerator`.
- Options: expo-crypto `randomUUID`; `crypto.randomUUID` if Hermes provides it; a hand-made generator.
- Why: platform crypto is the rule and a hand-made generator is a risk; the package is first party and small (security). If the runtime already has `crypto.randomUUID`, the package is not added.

### D-07: Direct dependencies and reasons
- Decided: expo, expo-router, expo-linking, expo-constants, expo-splash-screen, expo-status-bar, expo-system-ui, react-native-safe-area-context and react-native-screens come from the Expo Router template; expo-sqlite is D-02.
- Options: keep what Expo Router needs; remove more.
- Why: Expo Router requires them for tabs, links and safe areas, and every other template package was removed (smaller change). Dev tools: jest-expo, Jest 29, Testing Library v14, TypeScript and ESLint with the Expo config, as the spec fixes.

### D-08: react-dom override
- Decided: `overrides: { react-dom: 19.3.0 }` and no web support.
- Options: add react-dom as a direct dependency; override only; drop expo-router.
- Why: expo-router's peer chain asks for react-dom; the override keeps it transitive and pinned, and nothing renders on the web (smaller change).

### D-09: Two database connections
- Decided: a write connection for repositories and a `query_only` connection for lists and trends.
- Options: one connection; two connections.
- Why: a read-only code path cannot write even by mistake, and trends can depend on a read-only interface (security).

### D-10: Migrations edited in place until the first store release
- Decided: while no store build exists a migration changes directly when the spec changes it; after release it is never edited.
- Options: add a new migration for each change; edit in place.
- Why: nothing is installed outside the test builds, and the spec wants three clean migrations (smaller change).

### D-11: Part 1 shortcuts
- Decided: sheets use the built-in `Modal`; dates use previous and next buttons; no animation library; an in-memory fake sits beside the SQLite repository.
- Options: libraries for sheets, date pickers and animation; built-in parts.
- Why: the spec forbids a date picker library and the built-in parts meet the needs (simplicity, smaller change).

### D-12: Record expiry ships in Part 3
- Decided: Part 1 keeps records, enforces the 60-day window on new and changed dates and shows no "Records are kept for 60 days." line.
- Options: expire in Part 1; expire with memory in Part 3.
- Why: expiry must update stored memory in the same transaction, and the memory table arrives in migration 3; deleting records earlier would lose that history (correctness).

### D-13: An old date stays on edit
- Decided: editing a parking whose date is unchanged accepts a date older than 60 days.
- Options: always validate the date; validate only changed dates.
- Why: without expiry in Part 1 an old record could not be edited at all, for example to fix a typo in the lot number (correctness).

### D-14: Neutral cover for the app switcher
- Decided: a small `AppState` listener shows a plain cover when the app is not active; no screenshot blocking.
- Options: block screen capture (a flag or package); cover; nothing.
- Why: the spec keeps the user's own screenshots working and forbids extra risk; the cover needs no dependency, but the OS snapshot timing makes it best effort (security, simplicity).

### D-15: INTERNET blocked outside development builds
- Decided: the config plugin blocks `android.permission.INTERNET` unless the environment variable `PARKING_LOG_DEV_BUILD` is `1`.
- Options: always allow; always block; block unless a dev build.
- Why: Metro needs the permission in development, while a release has no network use and CI checks the APK (security).

### D-16: Name matching uses SQLite NOCASE
- Decided: building and zone names use `COLLATE NOCASE`, plus trimming and single spaces in the service.
- Options: NOCASE (ASCII case only); a custom collation; a normalised copy of the name.
- Why: it is built in and matches the spec SQL; non-ASCII capitals such as "É" and "é" are treated as different names, which is listed in known limitations (smaller change, simplicity).

### D-17: Test-only APK key before Part 4
- Decided: release builds in CI use Expo's public debug key and are named `parking-log-test.apk`.
- Options: generate a key in CI; use the public debug key; wait for Part 4.
- Why: the spec forbids creating or committing a key, and the public key marks the build as test only (security).

### D-18: expo-build-properties for release shrinking
- Decided: add `expo-build-properties` 58.0.12 (the version SDK 58 lists) to turn on code and resource shrinking in release builds and to set cleartext off in the Android build.
- Options: expo-build-properties; edit the generated Gradle files in CI; leave the defaults.
- Why: it is first party, runs inside `expo prebuild` and keeps `android/` out of the repository, while a Gradle patch would break on template changes (security, smaller change).

### D-19: Screens in src/screens, routes in src/app
- Decided: files in `src/app` only wrap a component from `src/screens`, so Expo Router never treats a helper file as a route.
- Options: put every component beside its route; separate routes and screens.
- Why: Expo Router turns each file under `src/app` into a route, and the tests render the screens without the router (correctness, simplicity).

### D-20: The damaged-file copy uses the SQLite backup call
- Decided: the copy of a damaged database is made with `backupDatabaseAsync` from expo-sqlite into a second file, with no file-system package.
- Options: expo-file-system copy; SQLite backup call; no copy.
- Why: it needs no new dependency; it is best effort and untested on a device, so the damaged file is never moved or removed whatever the copy does (smaller change, security).

### D-21: Links open the first tab only
- Decided: `src/app/+native-intent.ts` sends every link from outside to the root route.
- Options: validate each route in the screen; redirect all links; leave Expo Router's default.
- Why: the add and edit routes would otherwise be reachable by a link, and one redirect is easier to prove than many checks (security).

### D-22: Local ESLint plugin for the project rules
- Decided: the module border, SQL, expo-sqlite, media library and Expo-in-services rules are one small plugin in `eslint-rules/index.js`, with built-in rules for console and network globals.
- Options: a published plugin per rule; `no-restricted-imports` blocks; one local plugin.
- Why: borders depend on the importing file's module, which patterns cannot express, and a local file adds no dependency (security, smaller change).

### D-23: Jest runs in the Asia/Singapore time zone
- Decided: `tests/setup/timezone.cjs` sets `TZ` before the workers start; a test of a zone behind UTC runs in a child Node process.
- Options: set `TZ` inside a test; set it once for the run; a time library mock.
- Why: Jest copies `process.env` per test file, so a change inside a test never reaches Node's time zone (correctness).

### D-24: CI holds no write permission, CodeQL results stay an artifact
- Decided: every workflow has `contents: read` only; CodeQL runs with `upload: never` and keeps the SARIF file as an artifact.
- Options: grant `security-events: write` and upload to code scanning; read-only with an artifact; skip CodeQL.
- Why: a read-only token limits what a hostile dependency or action can do, and one test (T-CI-001) can then reject any `write` (security).

### D-25: Pin react-native-worklets, react-native-reanimated and react-native-gesture-handler to Expo's versions
- Decided: add the three packages as exact direct dependencies: react-native-worklets 0.13.3, react-native-reanimated 4.7.1, react-native-gesture-handler 3.3.0. T-CI-005 compares every locked package, at any depth, with `node_modules/expo/bundledNativeModules.json`.
- Licence and last release: all three are MIT. react-native-worklets 0.13.3 was published 2026-12-15, react-native-reanimated 4.7.1 on 2026-10-02, react-native-gesture-handler 3.3.0 on 2026-09-11.
- Why a package is added: expo-router lists them as peers, so npm installed the newest versions (0.15.0, 4.9.0, 3.5.2). expo-modules-core 58.2.4 does not build against react-native-worklets 0.15.0, and the CI build job failed on it. A direct dependency is the only way to pin a peer version; no other package does the job.
- Options: pin the three as direct dependencies; set `WORKLETS_STABLE_API_TARGET` or patch node_modules; use npm `overrides`.
- Why: Expo's own list is the tested set (correctness). A build flag or a patch hides the mismatch, and overrides would not state that the app uses these packages. The versions are still not imported by the app; they are present for expo-router.

### D-26: mobsfscan scans the generated Android project with a small ignore list
- Decided: the CI mobsfscan job runs `expo prebuild` and scans `src plugins android` with `.mobsf`. The file ignores `android/app/src/debug` and `android/app/src/debugOptimized`, and the rules `android_task_hijacking1` and `android_task_hijacking2`.
- Options: scan only the source (the old job, which never saw the manifest); scan the generated project with no ignores (the job fails on Expo template defaults); scan with a named ignore list; change MainActivity to singleInstance.
- Why: the debug variants hold the cleartext flag Metro needs and are not in the release APK, which `scripts/check-apk-permissions.mjs` checks. The task hijacking rules fire on `launchMode singleTask`, which the Expo template uses so a link opens the running app; singleInstance would break that. The risk stays listed in SECURITY.md section 5 (security kept, one rule family accepted with a reason).

### D-27: The damaged database and its copy are removed with deleteDatabaseAsync
- Decided: `removeDatabase` and `removeDamagedCopy` on the database opener call `deleteDatabaseAsync` from expo-sqlite. It removes the file and its -journal, -wal and -shm files. A "not found" error counts as already removed. Sidecars left without a main file are handled in D-30. Whether a copy already exists is checked by opening it and reading its schema: an unreadable or non-empty file counts as existing.
- Options: expo-file-system (new dependency); deleteDatabaseAsync; do nothing and keep the gap.
- Why: no new package (FRAMEWORK 3.8) and the same call covers all three files. The native code ignores a failure to remove -wal or -shm, so that part is best effort and not checked on a device (smaller change, security).

### D-28: The cover goes inside each list, recents screenshots are off on Android 13+, mobsfscan ignores stay
- Decided: AppCover shares its inactive state through a hook, and Sheet draws the same neutral cover inside its Modal. The config plugin adds `setRecentsScreenshotEnabled(false)` to MainActivity.onCreate (guarded by SDK_INT >= TIRAMISU, added once) and sets an empty taskAffinity on the launcher activity. FLAG_SECURE is not used.
- Options: cover inside each Modal; replace Modal with in-tree views; FLAG_SECURE; do nothing for lists.
- Why: Modal opens a separate window above the app cover, so the root cover cannot hide it. Replacing Modal changes focus and back handling on both platforms (smaller change). FLAG_SECURE blocks the user's own screenshots. setRecentsScreenshotEnabled covers the Android 13+ snapshot that the JS cover cannot beat in time.
- mobsfscan: an empty taskAffinity was tried. mobsfscan 1.2.0 still reports android_task_hijacking1 and android_task_hijacking2, because it reads the target SDK from `uses-sdk` in the source manifest, which Expo leaves to Gradle, and falls back to SDK 26. Rule 2 also needs singleInstance, which breaks links into the running app. So the two rules and the debug folders stay ignored in `.mobsf`, with these reasons (verified by running mobsfscan 1.2.0 on the prebuilt project).

### D-29: The device check also runs on pull requests, as a non-required check, and the Maestro flow is checked against src
- Decided: device-check.yml runs on `pull_request` and `workflow_dispatch`. It is not added to any required check list. Its Gradle step reuses the build job's approach (log file, kept exit code, error annotation, log artifact). A script test (T-CI-012) parses `.maestro/main-flow.yaml` and checks that every tapped or asserted text and id exists in `src`, and that the seven actions come in order. Maestro matches text as a case-insensitive regular expression, so the flow escapes `?` and the test reads the text as literal.
- Options: manual run only (as before); run on pull requests as non-required; make the check required; no source check of the flow.
- Why: a flow that nobody runs drifts from the screens (the old flow tapped "Building name" instead of "Filter buildings"). Running on pull requests finds this early, and not requiring it keeps a slow emulator job from blocking a merge (correctness over smaller change). The source test needs no emulator and no new package, so it can run in every `npm test`; it does not prove that Maestro finds the elements on a device.
- Changed after the first CI run (K-1.13.19..21): the flow asserts "Open air" in the level sheet, scrolls to "3" with `centerElement: true`, and confirms the delete dialog with the id `android:id/button1`, because the form behind the dialog also has a "Delete" button. That id is the only one the source test allows without finding it in `src`. The emulator step uses the profile `pixel_6`, and the job sets `MAESTRO_CLI_NO_ANALYTICS` to "1". The check stays non-required, with no `continue-on-error` and no retry. The profile `pixel_6` was later replaced (D-32); the flow passes in run 52939199510.
- Changed again (K-1.13.27..30, D-32): the emulator commands moved into `scripts/device-check.sh`, the profile is `Nexus 4` and the flow waits 90 s for the first screen, after run 52934755346 (a Pixel Launcher ANR dialog covered the app). Confirmed: run 52939199510 on 542bdf6 passed the flow in light and dark mode on the Nexus 4 profile.

### D-30: Start again keeps its own retry, sidecars are removed through expo-sqlite, and the review's remaining items
- Decided: (1) When `startAgain` removed the database file but could not remove the copy, it throws E_DB_DAMAGED with the "could not be removed" message, so the screen offers "Start again" (with its confirmation) and not "Try again". Removal is repeatable, so the retry finishes the job. A failure on the database file itself still gives "Try again", which is harmless because the damaged file is still there and the open reports damage again. (2) `removeIfPresent` handles "not found" by opening the file (which creates an empty main file), closing it and deleting again, so deleteDatabaseAsync also removes -journal, -wal and -shm that were left without a main file. Any other error is thrown. (3) A failed backup removes the partial copy. (4) CI: the Gradle output goes through `tee` in both workflows, and the build job greps the generated MainActivity.kt for `setRecentsScreenshotEnabled(false)`.
- Options for (1): remove the copy first and the database second; a new error state with its own button; reuse E_DB_DAMAGED for this one case. For (2): expo-file-system (new native dependency, new lockfile entry); the open-then-delete step; document the gap.
- Why: removing the copy first would delete the only kept copy while the damaged file stays and would change T-DB-018. A new state needs a new screen branch for the same behaviour. Reusing E_DB_DAMAGED needs no screen change and keeps the data-safety stance (correctness over a smaller change). The open-then-delete step avoids a native dependency (FRAMEWORK 3.8); it relies on SQLite creating the main file on open, which the Expo adapter test (mocked expo-sqlite) covers but a device has not confirmed.
- Not changed, with reasons: the `.mobsf` ignore of android_task_hijacking2 stays, because D-28 records that mobsfscan 1.2.0 was run on the prebuilt project and still reports it (it falls back to SDK 26), so removing the ignore would turn CI red for a false finding. The `pull_request` trigger of the device check stays (D-29): it is not a required check, so a red run blocks nothing, and running it is the only way to find out whether the flow works; the ambiguous taps are called out in the flow header and the first run will show them.

### D-31: The app icon is a car on a tissue pack, and the device check updates the Android command-line tools
- Decided: (1) The icon and splash show a navy car on a yellow tissue pack, tilted 8 degrees, on #2563EB, with no text. It replaces the "P" mark. iPhone has light, dark (navy) and tinted (grey) icons. Android has foreground and monochrome layers inside the 313 px safe circle and a #2563EB background colour. `docs/app-icon.md` tells the story ("chope", Singapore slang for saving a seat with a tissue pack). Yellow is used in the icon and splash only; the app keeps one accent colour. (2) The device-check workflow runs a step "Update the Android command-line tools" before the emulator step: it installs cmdline-tools 19.0 (for avdmanager) and latest, and puts avdmanager on the path. The job stays non-required and has no continue-on-error.
- Options for (1): keep the "P" mark; a map pin; a parking sign; the tissue pack. For (2): a different runner image; skip the emulator; update the tools.
- Why: a "P" and a pin say nothing specific about this app and a pin suggests location use (the app has none). The tissue pack is original, readable at small sizes and ties to the saved-spot idea. Yellow lines have a parking meaning in Singapore, so they are left out. The runner's sdkmanager is too old to install the emulator fully, and the first run failed at emulator creation (hardware-properties.ini), so the tools are updated first. This worked: in run 52929904298 the emulator started. The Maestro flow then failed at the "Levels" heading, which sits below the first screen of the level sheet (it opens at "Open air" and the basements), so the flow now scrolls to level 3. Maestro 2.14 did not substitute MODE in the flow name, so the name is plain text. The flow has not yet passed to the end and the screenshots have not been checked. The step compares no sdkmanager version: the new `latest` is the Android CLI, which has its own numbers (1.1.x), so a comparison with 19.0 was wrong, and a before and after comparison adds nothing the emulator start does not prove. The emulator action calls avdmanager by name from the PATH (checked in its source at the pinned SHA). The splash image is full size by the user's design; on Android 12+ it may be clipped to the round splash mask, to be checked on the CI screenshots, and it is not scaled (the user chose its size). resvg is MPL-2.0 and is a dev tool only: it is not shipped in the app and not modified. PNG bytes are checked on Linux only, so regenerating on another OS may change bytes. The icon generator adds two exact dev dependencies, @resvg/resvg-js and pngjs, which are not imported by the app (FRAMEWORK 3.8: reasons are the SVG renderer and PNG reader the script and tests need).

### D-32: The device check runs a script, uses the Nexus 4 profile and waits 90 seconds for the first screen
- Decided: (1) The emulator step uses the profile `Nexus 4` with 4 cores, 4096M RAM and disabled animations, and runs `bash scripts/device-check.sh`. The script installs the APK, sets `hide_error_dialogs` to 1, starts the app once with `am start -W` and checks `pidof`, runs the flow in light and dark mode (both always, exit 1 on any failure) and saves the device log of each phase next to the screenshots. (2) The flow waits up to 90 s for "No parking saved yet." directly after `launchApp`. (3) The inline boot wait, `sleep 20` and home key of K-1.13.25 are removed. T-CI-020 stays and now checks the script. Changes D-29.
- Options: keep the inline script and add sleeps; a larger device profile; only the longer wait; the script with logs.
- Why: run 52934755346 failed because a "Pixel Launcher isn't responding" dialog covered the correctly rendered app (hierarchy holds only `android:id/aerr_close` and `android:id/aerr_wait`; logcat shows MainActivity displayed after 2 s and no crash). A profile with fewer pixels loads the software-rendered emulator less. The emulator action already waits for `boot_completed`, so the extra waits only added time. A script can run both modes and be tested with stand-in commands, which an inline action script cannot. The app gets no logging; the device log of the empty emulator is enough to explain a failure. Not verified: that the new setup passes in CI.

### D-33: Four Expo packages for photos
- Decided: Add `expo-image-picker` (camera, system photo picker, pending result), `expo-media-library` (only `saveToLibraryAsync` and write-only permissions, imported from `expo-media-library/legacy`), `expo-image-manipulator` (resize and JPEG re-encode) and `expo-file-system` (photo files and temporary files) at the exact versions `npx expo install` picks for SDK 58. Each is checked against Expo's version list (T-CI-026).
- Options: a camera library (vision-camera, no); `expo-image` for display (not needed, React Native `Image` shows a file or a data address); writing the photo files with the picker's own cache (no, the app needs its own folder to delete and list files).
- Why: all four are first-party Expo modules with config plugins, no network and no analytics. The gallery access is limited to one function by a lint rule and a test (NF-SEC-17, NF-SEC-18). Not verified in the sandbox: that the Android build and the real camera, picker and library work on a device.

### D-34: Photos stay in memory until Save, and metadata is stripped twice
- Decided: The form holds new photos as bytes in memory and writes files only on Save (files first, then one database transaction, new files deleted on failure). Removing a saved photo takes effect on Save. Clean-up runs once from the home screen after its first list is shown. Besides the re-encode by the image processor, `stripMetadata` removes Exif, XMP and similar segments from the JPEG bytes and refuses bytes that are not a JPEG.
- Options: write the files when a photo is picked and delete them when the form is left (leaves files after a crash, and "files cleaned up after failed save" needs more cases); run clean-up in the root layout (can delay the first screen); trust the re-encode alone.
- Why: no file exists unless a record points to it, so a crash leaves nothing but the orphan sweep that runs anyway. A 1600 px JPEG at 0.7 is a few hundred kilobytes, so three fit in memory. The re-encode of the library is not under our control and a test cannot read a real encoder, so the second step makes "no GPS in the saved file" testable and does not rely on one package.

### D-35: Photo package versions, plugin options and the adapter APIs
- Decided: `npx expo install` (with EXPO_OFFLINE=1, the Expo version API returned HTML in the sandbox) picked expo-file-system 58.0.18, expo-image-manipulator 58.0.16, expo-image-picker 58.0.10 and expo-media-library 58.0.15, the versions in `expo/bundledNativeModules.json`; the `~` it wrote was removed so package.json holds exact versions, and the lock file was rebuilt with `npm install --package-lock-only` (expo-image-loader 58.0.3 comes in as a dependency of the picker and the manipulator; expo-file-system moved from a nested copy under expo to the top level, same version). The media library plugin gets `granularPermissions: []` and `photosPermission: false`, so it adds no READ_MEDIA_IMAGES, VIDEO or AUDIO and iOS gets only the add-only text; the READ_EXTERNAL_STORAGE and READ_MEDIA_VISUAL_USER_SELECTED it always adds are removed by the blocked list (seen on a prebuild). The adapter uses `ImageManipulator.manipulate(uri, { maxWidth, maxHeight })` (bounded while decoding, never enlarged), `saveAsync` as JPEG at PHOTO_QUALITY, the `File` and `Directory` classes of expo-file-system 58 and `saveToLibraryAsync`, `getPermissionsAsync(true)` and `requestPermissionsAsync(true)` from `expo-media-library/legacy`. On Android 13 and later no save permission is asked.
- Options: keep `~` ranges (the repository pins every package, T-SEC-020); the old `manipulateAsync` (deprecated in SDK 58); the legacy file system API (`expo-file-system/legacy`).
- Why: exact versions inside Expo's ranges keep `npm ci` and T-CI-005/T-CI-026 green, and the current APIs avoid deprecation warnings. The media library plugin still sets `requestLegacyExternalStorage` (Android 10 only); the library manifests' extra permissions are removed by the blocked list (checked on a prebuild, not on a merged APK).

### D-36: Test fixes during the photo code, and the clean-up start
- Decided: some Part 2 tests were wrong for reasons outside the behaviour they check and were fixed in their own commits before the code: T-DB-034 used a dynamic import that jest cannot run without `--experimental-vm-modules`; the adapter test read file constants inside `jest.mock` factories (jest refuses that); T-PHOTO-060, T-PHOTO-066 and T-PHOTO-096 saved parkings with a date in the future or more than 60 days back, which Part 1 refuses. No assertion changed. The empty slot buttons first read "Take" and "Choose" to fit a 96 dp slot; that broke SPEC 10.2, so the empty slot is now as wide as the form and the buttons read "Take photo" and "Choose photo" (T-PHOTO-080 checks the visible text). The list screen starts the photo clean-up 250 ms after its first list is shown, once per start. The parking service no longer imports the photos module at run time, only its types.
- Options: start the clean-up in the same render as the list (it then runs before the list is on screen in the tests and competes with the first frame); `requestAnimationFrame` (in jest it fires inside the first render as well).
- Why: the short wait keeps the first screen first and is not a background task. Without the run-time import, every user of the parking module (including the device check test) no longer loads the Expo adapters, which also made a mocked adapter test fail when it shared a jest worker with them.

### D-37: Clean-up reads the pending camera result first, and the sweep spares this session's files
- Decided: `cleanUp` asks the camera port for a pending result before it clears the picker cache. If one exists, the service holds it, skips the cache wipe and hands it to the next `recoverPending` call (the form). If the check fails, the cache is also left alone. The orphan sweep skips every file name the service made in this session, because the save of that photo may not have committed its row yet, and each removal is caught on its own so one locked file does not stop the others. T-PHOTO-063 now expects the single `recoverPending` call and still no camera capture.
- Options: recover in the form before the list clean-up (the app starts on the list, so the wipe still runs first); lock saves against the sweep (needs shared state between the parking and photo services); read file times (the store has no such call).
- Why: the held URI stays valid because the cache is not wiped, and the in-memory name set needs no new port. Files left by an earlier session are still swept, since no name in this session matches them. Device behaviour of the pending result is still not run.

### D-38: One pair of photo buttons, photos move with a phone transfer, and a recovered picker photo is not saved to the gallery
- Decided: (1) The form shows the photos in one row and "Take photo" and "Choose photo" once, while there are fewer than 3 photos. "Remove" is a word button. SPEC 10.2 is changed. (2) The device-transfer part of the Android 12 rules includes the photos, as SPEC 6.4 says. Cloud backup stays limited to the database folder. (3) The app marks the camera as open with an empty file in its cache folder. The file exists only while the camera is open. A held-back result found without it came from the picker, so it is attached and not saved to the gallery again.
- Options: keep three empty slots; change the spec to leave photos behind; never save a recovered photo; read the picker `assetId`.
- Why: three equal button pairs push the note off small screens; the rules did not match the spec; Android gives one held-back result for the camera and the picker without saying which, and `assetId` is empty for some pickers. Not checked on a device: the transfer and the recovery after Android closes the app.

### D-39: Memory is applied to the remaining records on read and never saved
- Decided: A card or a chip starts from the stored memory (scores of expired visits) and applies the building's remaining records in order, in memory, with the one pure scoring function. The result is not written. Only the expiry writes memory, one record at a time, oldest first.
- Options: save the memory after every parking save, edit and delete; rebuild the memory from all records each time (impossible once records expired).
- Why: an edit or a delete then corrects the card at once with no repair code, and the answer before and after a record expires is the same by construction (T-EXP-005). A saved running score would need an undo for every edit.

### D-40: Expiry is one transaction in a repository method, with the scoring function passed in
- Decided: `ExpiryRepository.expire(cutoff, apply)` reads the expired records oldest first, calls `apply` for each, saves the memory row, deletes the record and its photo rows, and then checkpoints the log. All of it is one transaction, so a failure changes nothing. The photo files are removed after it. The expiry service lives in the parking module and receives `applyVisit` from the trends module through the wiring file, so parking and trends never import each other. The 180-day memory removal is a second call.
- Options: expire in the service with one call per record (not atomic); import trends from parking (a module cycle with trends reading parking).
- Why: the read, score and delete must share one transaction, and the transaction belongs to the repository that owns the write connection. Passing the function keeps the module borders of SPEC 9.

### D-41: Trends reads through a query_only connection and two small reader interfaces
- Decided: The trends module defines `ParkingReader.listVisits()` and `MemoryReader.listMemory()`. Their SQLite implementation gets only the `read` connection (`PRAGMA query_only = ON`); the fake reads the shared fake data. The module imports no other feature module and nothing from Expo (lint rule `trends-stay-read-only`). Trends and the lists therefore cannot change data, even by mistake.
- Options: reuse the parking repository (it can write); one reader per screen.
- Why: SPEC 6.2 and 8.1 ask for read-only access for read-only code. Two small interfaces are what the service needs and each has two implementations.

### D-42: The photo folder name is one constant in a file with no imports
- Decided: `PHOTO_FOLDER` ('photos') lives in `src/shared/photo-folder.js` (CommonJS, imports nothing) with a `photo-folder.d.ts` for the types. Expo loads config plugins as plain Node and a `.ts` import from a plugin fails (CI run on PR #12). The photos adapter and `plugins/android-security.ts` import it. Tests mock the module with another value and check that the photo directory and the backup rules follow, and that neither file holds the literal.
- Options: a `.ts` file (fails under the Expo config loader); a JSON file (changes the import and the mocked path in the tests); only a test that two literals match; export the folder from the adapter (the plugin would load Expo packages while the config is read).
- Why: one source cannot drift, and a file with no imports loads under the Expo config loader. The test would still catch a future second copy.

### D-43: Trends screen choices: ranges from one list, cards from memory, no chart library
- Decided: The 4 and 8 week switch is built from `RANGE_DAYS` (28 and 56). Bars are plain views whose height comes from the count. A range with no records shows one sentence and the usual-level cards stay, because they do not depend on the range. A building with a visit or a memory gets a card, Home first, then the most recent use. A line with no trend (both periods empty) shows no arrow and no word. Chips use the same data as the card, one tap fills zone and level and never the lot number. UIUX.md section 9 has the sizes. The ui-ux-pro-max search could not be run (its repository is unreachable from the sandbox), so the design comes from UIUX.md and the theme.
- Options: a chart package (a new dependency and an unknown accessibility story); hiding the cards when the range is empty; always showing three lines per card.
- Why: no package is needed for four to eight bars, and each bar can carry its own spoken label. Cards describe habit and not the range. Fewer lines are honest when the user has fewer levels.

### D-44: Hallmark is a read-only checklist and is not installed
- Decided: Hallmark (nutlope/hallmark at commit 04977e15f3dfd6ee4b74c887dac3eb52665d6c92) is used as a review checklist for app screens and charts (SPEC.md 8.2, row E). Its files are read from the source and not copied into the repository. Its scripts, themes, photos and tokens are not used, and no package is added.
- Options: install it and run its scripts; copy its rules into the repository; skip it.
- Why: it is made for websites, and SPEC.md, UIUX.md and the theme file already set this app's rules and win where they differ. Reading the checklist costs nothing and can find real problems in states, charts and dark mode.

### D-45: Store rules checked on 31 Dec 2026, with what is verified and what is not
- Decided: Read on the official page on 31 Dec 2026: [target API](https://support.google.com/googleplay/android-developer/answer/11926878) (new apps and updates must target Android 16, API 36, from 31 Aug 2026; an extension request runs to 1 Nov 2026; existing apps need API 35 to stay available to new users on newer OS), [Play listing limits](https://support.google.com/googleplay/android-developer/answer/9859152) (name 30, short description 80, full description 4000, version code up to 2100000000, upload as `.aab` with Play App Signing) and [Play screenshots](https://support.google.com/googleplay/android-developer/answer/9866151) (phone: 2 to 8 images, PNG without alpha or JPEG, up to 8 MB, each side 320 to 3840 px, long side at most 2.3 times the short side). Read on the official page in the review on 1 Jan 2027: the [16 KB page size rule](https://developer.android.com/guide/practices/page-sizes) (apps that target API 35 or higher; an update without support cannot be released from 1 Feb 2027), [Apple upload minimums](https://developer.apple.com/news/upcoming-requirements/) (Xcode 26 and the iOS 26 SDK since 28 Apr 2026, deployment target iOS 13 or later since 9 Sep 2026; the page names no iOS 27 or iOS 15 rule), the [App Store text limits](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information) (promotional text 170, description 4000, keywords 100 bytes and each longer than two characters, what's new 4000), the Play feature graphic (required, 1024 by 500, no alpha, on the screenshots page above) and the [closed test for new personal accounts](https://support.google.com/googleplay/android-developer/answer/14151465) (12 testers, 14 days in a row). Still UNVERIFIED: the App Store name and subtitle limits (30 each), the screenshot sizes of Apple and the [privacy manifest](https://developer.apple.com/documentation/bundleresources/privacy-manifest-files) page. Check them in App Store Connect.
- Options: trust P9 without a check; wait for network access; write only the facts that were read.
- Why: a wrong limit would fail a store upload late, so each claim says whether it was read, and the checks (package script, listing test) use the values above until the owner confirms them.

### D-46: The sheet and the photo viewer read the insets from the safe-area context
- Decided: `Sheet` adds the bottom inset to the padding of its scrolling content and `PhotoViewer` pads by all four insets, both read with `useContext(SafeAreaInsetsContext)` (no provider means 0). The tests use `SafeAreaProvider` with `initialMetrics` and an inset of 48. The photo viewer no longer uses `SafeAreaView`, which a Modal may leave at 0 on Android.
- Options: `useSafeAreaInsets()` (throws when there is no provider, so every existing sheet test would need one); `SafeAreaView` in the sheet (padding lands outside the scroll area, so the last row cannot scroll above the bar); a fixed padding (wrong on phones with a gesture bar).
- Why: content can scroll above the bar, and no existing test changes. A later look at a real device is still needed (not run here).

### D-47: Free orientation, one content width, iPhone only on iOS
- Decided: Android orientation is `default` because Android 16 ignores a portrait lock on large screens anyway; every screen limits its content to MAX_CONTENT_WIDTH (640 dp) and centres it; iOS stays iPhone only (`supportsTablet` false).
- Options: keep the portrait lock (ignored on tablets, so the layout is untested there); a second tablet layout (more code, nobody asked for it); `supportsTablet` true.
- Why: one narrow layout works at 320 dp, in landscape and on tablets, with the least code.

### D-48: Version code from STORE_BUILD_NUMBER, name from package.json
- Decided: `package.json` holds the one semver name. `android.versionCode` and `ios.buildNumber` come from the environment variable STORE_BUILD_NUMBER (CI: `github.run_number`; default 1; whole number from 1 to 2100000000, otherwise the config stops).
- Options: a number written in app.json by hand (forgotten, so the store refuses the upload); `autoIncrement` of EAS (needs an Expo account and a server); a date-based number.
- Why: it rises with every CI run with no account and no commit, and a wrong value stops the build instead of reaching the store.

### D-49: Release workflow, policy page and package check use no new package
- Decided: `store-release` is by hand only in the environment `store` and is the only workflow with secrets; it signs after the build with `apksigner`, `jarsigner` and `xcodebuild` (the generated Gradle project is not in the repository to patch) and makes the SBOM with `npm sbom --sbom-format cyclonedx` (npm 10 and later). `pages` copies `docs/privacy` to `_site/privacy` (so the address ends in `/privacy/`) and publishes it with GitHub's own Pages actions pinned to SHAs. The package check is one `.mjs` file that reads zip and ELF headers itself. The policy link opens the page with `Linking.openURL` (the browser does the network call, the app needs no INTERNET).
- Options: Fastlane or EAS Submit (accounts, and an automatic store submit that P9 forbids); a CycloneDX action (a third-party action to pin and trust); a site generator for the policy; a WebView in the app (needs INTERNET).
- Why: no new dependency (checked with NF-STORE-16), fewer secrets, and the release stays a manual decision by the owner. The 60 MB size limit in the package check is our own, chosen to catch a build that grew by mistake.

### D-50: iOS privacy manifest from the installed packages, deployment target 16.4
- Decided: `ios.privacyManifests` lists the union of the `PrivacyInfo.xcprivacy` files found in `node_modules` on the day of Part 4: react-native (FileTimestamp C617.1, UserDefaults CA92.1, SystemBootTime 35F9.1), expo-constants (UserDefaults CA92.1), expo-file-system (FileTimestamp 0A2A.1 and 3B52.1, DiskSpace E174.1 and 85F4.1), expo-media-library (FileTimestamp 0A2A.1), expo-system-ui (UserDefaults CA92.1). No package ships a tracking domain or collected data type. `ios.deploymentTarget` is 16.4.
- Options: no app-level manifest (relies on each pod's own bundle, and Apple reads the app's merged manifest); 15.1 (the P9 floor, but Expo SDK 58 podspecs for expo-modules-core and expo-sqlite require 16.4).
- Why: the merged list matches what the code can touch (correctness), and 16.4 is the lowest target that builds. The manifests were read from files, not from the Apple page (not fetched, D-45). The other packages have no manifest of their own.

### D-51: Store texts claim what was checked, the release stays a draft
- Decided: the policy page and the iPhone listing say the app's own code makes no network request, not that the phone has no network access (iOS has no system block, SECURITY section 5). The dependency table says "None known". The Android backup note says the database folder only. The store release creates a draft GitHub Release marked sideload only, `check-secrets` stops on an existing release before the builds, the build number is `run_number * 100 + run_attempt`, and `check-store-package.mjs` also requires `maxSdkVersion="32"` on WRITE_EXTERNAL_STORAGE.
- Options: keep the plain "no network access" wording; publish the release at once; keep `run_number` alone.
- Why: a public policy must match what was verified (correctness). A draft lets the owner run the manual checks first (safety). `run_number` does not change on a re-run, so a second upload would be rejected as a duplicate code.
- Not changed, see `.kiro/specs/part-4-store/review.md`: the iOS signing overrides (cannot be tried here) and the aab manifest read (apkanalyzer cannot print a bundle manifest).

### D-52: One platform at a time, and the profile only on the app target
- Decided: `store-release` asks for android (default), ios or both and checks only the secrets of that choice. `scripts/set-ios-signing.mjs` writes the signing settings into the app target of the generated project and turns off separate signing of the Pods targets.
- Options: always need all eight secrets (Android waits for a paid Apple account); signing settings on the `xcodebuild` command line (they reach every target, and Xcode stops with "does not support provisioning profiles"); Fastlane (a new tool).
- Why: Android can go out first, and the iOS build no longer has a known reason to fail. The signed iOS build has still never run.

### D-53: One size limit per file type
- Decided: the package check allows an `.apk` up to 112 MB and an `.aab` up to 76 MB, about 20 percent above the sizes measured in CI run 53004696317 (`.apk` 92.9 MB, `.aab` 63.1 MB). The numbers are our own, not store rules.
- Options: keep one limit of 60 MB (both real files fail); one raised limit for both types (too loose for the `.aab`); drop processor types or libraries to fit (changes the app, not wanted).
- Why: the `.apk` holds native code for four processor types and is much bigger than what Play sends to one phone, so one number fits neither file; per-type limits still catch a build that grew by mistake.

### D-54: Framework version 2 with a lifecycle checklist
- Decided: FRAMEWORK.md version 2 lists every stage of the work. LIFECYCLE.md answers each item with proof, a reason or what is missing, and CI checks it. Finished Parts keep their single test table.
- Options: keep version 1 (it does not mention releases, documents, upkeep or how to plan end-to-end tests, and nobody noticed that the licence audit was missing); rewrite all earlier Parts in the new format (much work, no better product).
- Why: a stage that is left out is now visible, and a claim without proof fails the build (correctness, smaller change).

### D-55: Licences that are allowed
- Decided: MIT, MIT-0, ISC, BSD-2-Clause, BSD-3-Clause, Apache-2.0, 0BSD, BlueOak-1.0.0, CC0-1.0 and Unlicense. Recorded exceptions are in `scripts/licence-exceptions.json`: @resvg/resvg-js and lightningcss (MPL-2.0), caniuse-lite (CC-BY-4.0), argparse (Python-2.0) and exit (no field in the lock file, MIT in its own package.json).
- Options: allow these licences for every package; remove the packages (Expo and Jest bring them in).
- Why: each exception is a build or test tool that is used unmodified and is not in the app, so a new package with such a licence still fails the audit.

### D-56: Coverage limits
- Decided: line coverage of at least 90 percent in `src/features`, 80 in `src/shared` and 70 in `src/screens`, the defaults of FRAMEWORK.md section 5. The tests were above all three when the limits were set.
- Options: no limit (as before); one number for everything; a limit at today's value (every small change would fail).
- Why: the rules of the app need the most proof, and the screens are also covered by the emulator flow. The files that talk to the phone (camera, database driver) are low because they cannot run in Node.

### D-57: User journeys after the screens, and one end-to-end test for each
- Decided: UIUX.md section 10 describes eight journeys, each with one functional flow. They come after the code here and are checked against it. A new screen or a changed path starts with its journey.
- Options: no journeys (the flows would have no stated purpose); write them only for a next project (the missing flows of this app would again be chosen by chance).
- Why: a journey says which paths matter, so a missing test is visible (correctness). They are not based on interviews, and the document says so.

### D-58: Every flow runs twice, on an emulator and in Node
- Decided: the emulator run stays optional and covers layout, keyboard and Android. `tests/helpers/maestro.tsx` replays the same flow files on the real screens in the required job test.
- Options: emulator only (a changed text is found late, in a check that is not required); make the emulator check required (slow, and it can fail because of the runner); a second set of tests (two descriptions of one journey).
- Why: one file per journey, a fast required check, and no claim that Node proves the layout (correctness, lower cost).

### D-59: The preview of the back gesture is off
- Decided: `predictiveBackGestureEnabled` is false. It was true since Part 4.
- Options: keep it on (React Native 0.88 registers its back callback only on Android 16 and later, see `ReactActivity.java` and `AndroidVersion.kt`, so on Android 13 to 15 the system handles back itself and leaves the app, without the discard question); keep it on and add our own native callback (more native code to maintain); support Android 16 and later only.
- Why: back has to work on every supported version (correctness), and false is the default of Expo. Lost: the small preview animation. Look again when React Native registers the callback on older versions. Found by T-JNY-005 on the emulator with Android 14. The tests in Node replace the router and could not see it.

### D-60: Fixed versions of three development packages through overrides
- Decided: `overrides` set minimatch 11.0.31 for @expo/fingerprint, glob 15.0.14 and minimatch 11.0.31 for test-exclude 7, and parse5 8.1.1 for jsdom and @types/jsdom.
- Options: wait for Expo, Jest and jsdom (the alerts stay open, and no fixed version is inside the ranges they ask for, so Dependabot cannot open a pull request); `npm audit fix --force` (it goes back to Expo 52); dismiss the alerts as development only.
- Why: security first, at a low cost. None of the packages is in the app. With the old and the new packages the JavaScript bundle, the generated Android project, the Expo fingerprint and the test coverage were the same. Lost: these tools run with a major version they did not ask for. Look at each override at every Expo SDK update and remove it when the tool asks for a fixed version itself.
