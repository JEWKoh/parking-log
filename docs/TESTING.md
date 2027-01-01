# Tests and proof

## Commands

- `npm run lint`: ESLint with the project rules in `eslint-rules` (no network calls in `src`, photo packages only in `adapters.ts`, features used through `index.ts`).
- `npm run typecheck`: TypeScript in strict mode.
- `npm test`: Jest with `jest-expo` and Testing Library. The SQL tests run the real SQL on `node:sqlite`. Both repositories of each feature (SQLite and in memory) pass the same contract suite.
- `npm run traceability`: checks that each requirement has a scenario and a test.
- `npm run test:coverage`: the same tests with a lower limit for the covered lines: 90 percent in `src/features`, 80 in `src/shared`, 70 in `src/screens`.
- `npm run lifecycle`: checks that every stage in [LIFECYCLE.md](../LIFECYCLE.md) is done with proof, not needed with a reason, or open.
- `npm run licences`: checks the licence of every package in the lock file.

## Counts

From a local run on this branch: 573 tests in 60 suites, and traceability reports 202 requirements, 483 scenarios and 484 tests. CI on main runs the same checks: [run 53062176359](https://github.com/JEWKoh/parking-log/actions/runs/53062176359).

## Checks that run only on GitHub

- Device check (`.github/workflows/device-check.yml`, `bash scripts/device-check.sh`): builds the APK, starts an Android emulator (profile `Nexus 4`, API 34) and runs the Maestro flow in `.maestro/main-flow.yaml` in light and dark mode. Run 53017290462 on 8ca65a6 passed on pull request 13 ([run](https://github.com/JEWKoh/parking-log/actions/runs/53017290462)); run 52939199510 on 542bdf6 passed earlier. Screenshots and logs are in the run artifact. It runs on pull requests and is not a required check.
- End-to-end flows, in the same check (`bash scripts/device-journeys.sh`): seven more user journeys (`.maestro/functional`) and eight technical flows (`.maestro/technical`): restart, refused camera, code as a name, 320 dp with the largest text, landscape, data of the first version, 600 parkings with 300 photos, backup and restore. [run 53095511266](https://github.com/JEWKoh/parking-log/actions/runs/53095511266) passed.
- Store check (`.github/workflows/store-check.yml`): the package check (`scripts/check-store-package.mjs`) on a real `.apk` and `.aab`, and an iOS simulator build without signing. Run 53017290509 on 8ca65a6 passed.
- Pages (`.github/workflows/pages.yml`): run 53062176412 on main passed and published the privacy policy page at [jewkoh.github.io/parking-log/privacy/](https://jewkoh.github.io/parking-log/privacy/).
- Store release (`.github/workflows/store-release.yml`) has not run.

## Flows in Node

`npm test` also replays every flow of `.maestro` on the real screens with the real SQL. It finds a changed text or a missing step in seconds. It does not check layout, scrolling, the keyboard or the screens of Android.

## What is not covered

Taking a photo with the camera, a screen reader, full storage and the oldest Android are manual checks. They are in [release-tests.md](release-tests.md) with their result. Nothing was run on an iPhone.
