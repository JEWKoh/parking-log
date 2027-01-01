# Tests and proof

## Commands

- `npm run lint`: ESLint with the project rules in `eslint-rules` (no network calls in `src`, photo packages only in `adapters.ts`, features used through `index.ts`).
- `npm run typecheck`: TypeScript in strict mode.
- `npm test`: Jest with `jest-expo` and Testing Library. The SQL tests run the real SQL on `node:sqlite`. Both repositories of each feature (SQLite and in memory) pass the same contract suite.
- `npm run traceability`: checks that each requirement has a scenario and a test.

## Counts

From a local run on this branch: 544 tests in 58 suites, and traceability reports 181 requirements, 457 scenarios and 458 tests. CI on main runs the same checks: [run 53062176359](https://github.com/JEWKoh/parking-log/actions/runs/53062176359).

## Checks that run only on GitHub

- Device check (`.github/workflows/device-check.yml`, `bash scripts/device-check.sh`): builds the APK, starts an Android emulator (profile `Nexus 4`, API 34) and runs the Maestro flow in `.maestro/main-flow.yaml` in light and dark mode. Run 53017290462 on 8ca65a6 passed on pull request 13 ([run](https://github.com/JEWKoh/parking-log/actions/runs/53017290462)); run 52939199510 on 542bdf6 passed earlier. Screenshots and logs are in the run artifact. It runs on pull requests and is not a required check.
- Store check (`.github/workflows/store-check.yml`): the package check (`scripts/check-store-package.mjs`) on a real `.apk` and `.aab`, and an iOS simulator build without signing. Run 53017290509 on 8ca65a6 passed.
- Pages (`.github/workflows/pages.yml`): run 53062176412 on main passed and published the privacy policy page at [jewkoh.github.io/parking-log/privacy/](https://jewkoh.github.io/parking-log/privacy/).
- Store release (`.github/workflows/store-release.yml`) has not run.

## What is not covered

Photos, the Trends tab, the form buttons and the 60-day clean-up are tested in Node with stand-ins only. The Maestro flow cannot check the camera, the clean-up or the form buttons. The release checks in [release-tests.md](release-tests.md) are all marked not run.
