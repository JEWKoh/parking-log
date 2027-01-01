# LIFECYCLE.md

One row for every item of FRAMEWORK.md section 8. Checked by `scripts/check-lifecycle.mjs`. Profile: Mobile (section 10).

| ID | Status | Proof or reason |
|---|---|---|
| L-PLAN-01 | done | `SPEC.md` sections 1 and 2 |
| L-PLAN-02 | done | `SPEC.md` section 3 and the task lists in `.kiro/specs/` |
| L-PLAN-03 | done | Store rules with source and date in `DECISIONS.md` D-45, security risks in `SECURITY.md` section 1 |
| L-REQ-01 | done | `.kiro/specs/part-1-records/requirements.md` and the same file of each Part |
| L-REQ-02 | done | NF requirements in `.kiro/specs/part-1-records/requirements.md` and the same file of each Part |
| L-REQ-03 | done | `scripts/check-traceability.mjs`, T-CI-002 |
| L-DES-01 | done | `docs/ARCHITECTURE.md`, `SPEC.md` section 9 |
| L-DES-02 | done | `SPEC.md` section 5, `src/shared/db/migrations.ts`, T-DB-041 |
| L-DES-03 | not needed | The app has no server and calls no API |
| L-DES-04 | done | `UIUX.md`, `src/shared/theme/index.ts`, T-UI-005 |
| L-DES-05 | done | `SECURITY.md` sections 1 and 2 |
| L-DES-06 | done | `DECISIONS.md` |
| L-BLD-01 | done | `eslint.config.js`, `eslint-rules/index.js`, `tsconfig.json`, job check in `.github/workflows/ci.yml` |
| L-BLD-02 | done | https://github.com/JEWKoh/parking-log/commits/main (type test before feat or fix), rule in `SPEC.md` 7.6 |
| L-BLD-03 | done | `package-lock.json`, T-SEC-020, T-CI-005 |
| L-BLD-04 | done | `docs/RUN-LOCALLY.md`, `STORE-CHECKLIST.md` |
| L-BLD-05 | done | T-SEC-005, T-SEC-006, T-SEC-022 |
| L-TST-01 | done | `jest.config.js` limits, job test in `.github/workflows/ci.yml`, T-CI-034 |
| L-TST-02 | done | T-JNY-001 to T-JNY-008, one for each journey in `UIUX.md` section 10, on an emulator: https://github.com/JEWKoh/parking-log/actions/runs/53095511266. Taking a photo with the camera is a manual check |
| L-TST-03 | done | T-DEV-001 to T-DEV-008, on an emulator: https://github.com/JEWKoh/parking-log/actions/runs/53095511266. What is not automated is in `.kiro/specs/part-6-journeys/design.md` section 3 |
| L-TST-04 | open | Labels, 48 dp targets and large text are tested in Node (T-UI-004, T-UI-021). No screen reader pass and no scan on a device |
| L-TST-05 | done | T-DEV-007 with 600 parkings and 300 photos: 399 ms until the first screen on the emulator, https://github.com/JEWKoh/parking-log/actions/runs/53095511266. Not measured on a phone |
| L-TST-06 | done | T-DEV-006 opens a database of the first version in the built app, https://github.com/JEWKoh/parking-log/actions/runs/53095511266. T-DB-031 and T-DB-041 check the SQL |
| L-TST-07 | open | `docs/release-tests.md`: the camera, the screen reader, full storage and the oldest Android are not run |
| L-SEC-01 | done | Job secret-scan in `.github/workflows/ci.yml` |
| L-SEC-02 | done | Jobs audit and dependency-review in `.github/workflows/ci.yml` |
| L-SEC-03 | done | `scripts/licence-audit.mjs`, `scripts/licence-exceptions.json`, T-CI-033 |
| L-SEC-04 | done | Jobs codeql and mobsfscan in `.github/workflows/ci.yml`, T-CI-011 |
| L-SEC-05 | done | `scripts/check-apk-permissions.mjs`, T-SEC-039, T-CI-001 |
| L-SEC-06 | done | `SECURITY.md` section 3, `docs/privacy/index.html`, https://jewkoh.github.io/parking-log/privacy/ |
| L-REV-01 | done | `.kiro/specs/part-1-records/review.md`, `.kiro/specs/part-2-photos/review.md`, `.kiro/specs/part-3-trends/review.md`, `.kiro/specs/part-4-store/review.md`, `.kiro/specs/part-5-quality/review.md` |
| L-REV-02 | done | Checks with broken code in `.kiro/specs/part-2-photos/review.md` and `.kiro/specs/part-3-trends/review.md` |
| L-REV-03 | open | `.kiro/specs/part-3-trends/review.md` has a design check of the Part 1 to 3 screens against a checklist. No review records that anyone looked at the light and dark screenshots of `.github/workflows/device-check.yml` or at a small screen. Part 4 has no design check |
| L-REV-04 | open | Nobody has read the whole project as a newcomer and reported what is unclear |
| L-REL-01 | done | T-STORE-009, T-STORE-010, `.github/workflows/store-release.yml` |
| L-REL-02 | done | `STORE-CHECKLIST.md`, T-STORE-024 |
| L-REL-03 | done | `scripts/check-store-package.mjs`, `.github/workflows/store-check.yml`, T-STORE-022 |
| L-REL-04 | done | `STORE-CHECKLIST.md`, section "If a release is bad" |
| L-REL-05 | open | `store-release` writes an SBOM (T-STORE-026), and that workflow has never run |
| L-DOC-01 | done | `README.md` |
| L-DOC-02 | done | `docs/LIMITATIONS.md`, `SECURITY.md` section 5 |
| L-DOC-03 | done | `docs/RUN-LOCALLY.md`, `docs/TESTING.md` |
| L-DOC-04 | done | `LICENSE` and `scripts/licence-exceptions.json`. The app holds no third-party art or fonts |
| L-OPS-01 | done | `.github/dependabot.yml`, T-CI-004 |
| L-OPS-02 | done | `SECURITY.md` section "Reporting a problem", https://github.com/JEWKoh/parking-log/issues |
| L-OPS-03 | done | T-DEV-008: backup, new install and restore with the test backup service of Android, https://github.com/JEWKoh/parking-log/actions/runs/53095511266. Not tried with a Google account |
| L-OPS-04 | open | A failure is shown in the app (T-DB-009, T-DB-021), but nobody is told. The app sends no crash data (`SECURITY.md` sections 3 and 4) and is not published, so no store crash report exists yet |
