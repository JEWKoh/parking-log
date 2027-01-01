# Part 6 Journeys: review (K-6.1.6)

Green run: [53095511266](https://github.com/JEWKoh/parking-log/actions/runs/53095511266) on 46ff6c2. Annotation: "End-to-end flows: 15 passed, 0 problems". All checks on 46ff6c2 succeeded. No flow was removed.

## Result of each flow (17 flow runs, all passed)
T-JNY-001 light 1m 41s, dark 1m 24s; T-JNY-002 51s; T-JNY-003 1m 28s; T-JNY-004 35s; T-JNY-005 (discard) 28s; T-JNY-006 34s; T-JNY-007 1m 31s; T-JNY-008 52s; T-DEV-001 34s; T-DEV-002 14s; T-DEV-003 35s; T-DEV-004 1m 20s; T-DEV-005 (landscape) 50s; T-DEV-006 22s; T-DEV-007 30s; T-DEV-008 4s.

T-DEV-005 pictures are 1280 x 768 and landscape-window.txt shows cur=1280x768 rotation=1. T-DEV-007: 399 ms until the first screen with 600 parkings and 300 photos, on the emulator.

## Runs (4 of 4 allowed)
1. 53086354107 on 0dfe089: 14 of 15. T-JNY-005 failed at 'Discard changes\?' after back. The upload failed because Maestro folder names held ':'.
2. 53090523496 on 4835d01: 14 of 15. Same failure, the picture showed the home screen of the phone. T-DEV-005 passed with pictures of 768 x 1280, so it never turned.
3. On 135b42c: replaced by the next push, not used.
4. 53095511266 on 46ff6c2: green.

## Fixes
- 4835d01: clean folder names for the upload (EXIT trap in device-journeys.sh); hideKeyboard in discard.yaml.
- 135b42c: a BackHandler listener in the form. Reverted in f92ec3c: React Native 0.88.2 sends hardwareBackPress only from ReactActivity.onBackPressed, which Android 13 to 15 does not call with predictive back.
- df76a64 and 95edff4: predictiveBackGestureEnabled false (D-59). This was the app bug found by T-JNY-005: on Android 13 to 15 back left the app without the discard question and typed text was lost.
- 46ff6c2: the landscape flow locks the window manager to landscape and the script measures the pictures.

## Mutation checks (run on this commit, each restored with git checkout, git diff --stat of src, app.json and scripts empty)
| Change | Test | Result |
|---|---|---|
| parking-form.tsx title 'Discard changes?' to 'Discard?' | journeys.test.tsx -t 'T-CI-035.*discard' | killed: discard.yaml replay failed (1 failed) |
| app.json predictiveBackGestureEnabled false to true | back-handling.test.tsx | killed: T-STORE-001 failed (1 failed, 2 passed) |
| device-journeys.sh landscape check line replaced by `true` | journeys.test.tsx -t landscape | killed: T-CI-038 landscape pictures in portrait failed (1 failed, 1 passed) |

No mutation survived.
## Not done
Camera, screen reader, full storage, oldest Android and any phone are not run (release-tests.md).
