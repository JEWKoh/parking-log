# Part 6 design: journeys

## 1. Scope

End-to-end tests, test data, scripts and documents. No change in `src`, no new package, no new permission, no test-only path in the app.

## 2. Files

| File | What it does |
|---|---|
| UIUX.md section 10 | The eight user journeys |
| .maestro/main-flow.yaml | Journey 1, in light and dark mode, as before |
| .maestro/functional/ | Journeys 2 to 8 |
| .maestro/technical/ | Eight technical flows |
| .maestro/shared/ | Steps that several flows use |
| scripts/device-journeys.sh | Prepares the emulator for each flow, runs it and reports |
| scripts/make-device-data.mjs | Writes the two test databases from the app's migrations |
| tests/helpers/maestro.tsx | Replays a flow in Node on the real screens |
| tests/scripts/journeys.test.tsx | The replay and the checks of the scripts |
| scripts/check-traceability.mjs | Also reads the T-ID in the name of a flow |

The databases are copied to the emulator as root, which the test image allows. The APK is the same release build as before.

## 3. What is not automated

| Topic | Reason |
|---|---|
| Taking a photo with the camera | The camera is a screen of Android that differs per phone. Manual check |
| Screen reader | A person has to listen. Manual check |
| Full storage, oldest Android | Not part of this emulator run. Manual check |
| No network | The app has no network use and no permission for it (T-SEC-039) |

## 4. Test plan

Functional tests:

| T-ID | F-ID | Level | Given | When | Then |
|---|---|---|---|---|---|
| T-JNY-001 | F-JNY-01 | e2e | An empty app | Journey 10.1 | It saves, corrects and deletes a parking, sets Home and deletes everything |
| T-JNY-002 | F-JNY-02 | e2e | An empty app | Journey 10.2 | One tap fills the level, and Save asks for the lot number |
| T-JNY-003 | F-JNY-03 | e2e | An empty app | Journey 10.3 | The zone is saved, a used zone stays, an unused one goes, and the new name shows |
| T-JNY-004 | F-JNY-04 | e2e | An empty app | Journey 10.4 | The list shows yesterday's date |
| T-JNY-005 | F-JNY-05 | e2e | An empty app | Journey 10.5 | The app asks, and keeps or discards as chosen |
| T-JNY-006 | F-JNY-06 | e2e | An empty app | Journey 10.6 | Three messages are shown, and the corrected form is saved |
| T-JNY-007 | F-JNY-07 | e2e | An empty app | Journey 10.7 | The new name shows, the used building stays and the unused one goes |
| T-JNY-008 | F-JNY-08 | e2e | An empty app | Journey 10.8 | The photo opens full screen and is gone after Remove and Save |

Technical tests:

| T-ID | F-ID or NF-ID | Level | Case | Expected |
|---|---|---|---|---|
| T-DEV-001 | NF-DEV-01 | e2e | A saved parking; the app is stopped and started again | The parking is still in the list |
| T-DEV-002 | NF-DEV-02 | e2e | The camera permission is refused; the user taps Take photo | A message says that the camera is off and Choose photo works |
| T-DEV-003 | NF-DEV-03 | e2e | An empty app; code is typed as a building name and saved | The list shows the code as text |
| T-DEV-004 | NF-DEV-04 | e2e | 320 dp, font scale 2 and the three-button bar; the user adds a parking and opens every list | Every field and every last row can be reached |
| T-DEV-005 | NF-DEV-05 | e2e | A phone turned on its side; the user adds a parking and opens Trends | The parking is saved and Trends can be read |
| T-DEV-006 | NF-DEV-06 | e2e | A database of the first version with records from 70 days ago; the app starts | The newest parking is shown, the old ones are gone and their level is offered |
| T-DEV-007 | NF-DEV-07 | e2e | 600 parkings and 300 photos; the app starts and the list is scrolled | The rows and the counts are right and the start time is reported |
| T-DEV-008 | NF-DEV-08 | e2e | A saved parking and a backup; the app is removed and installed again | The parking is in the list |
| T-CI-035 | NF-CI-19 | component | Every flow, replayed in Node | Passes |
| T-CI-036 | NF-CI-19 | component | Wrong text, missing control, unclear tap | The replay fails and names it |
| T-CI-037 | NF-CI-19 | script | Journeys against flows | One flow per journey, one T-ID per flow |
| T-CI-038 | NF-CI-20 | script | The device script with stand-in tools: pass, failed flow, screen not turned, refused backup, failed install | Runs all, names the failure, exit code |
| T-CI-039 | NF-CI-20 | script | The test data | Versions, counts and dates are right |
| T-CI-040 | NF-CI-20 | config | The workflow | A second emulator step with the same settings |
