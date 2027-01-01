# Part 5 design: quality

## 1. Scope

Scripts, CI steps and documents only. No change in `src`, no new package, no new permission.

## 2. Files

| File | What it does |
|---|---|
| FRAMEWORK.md | Version 2, copied unchanged |
| LIFECYCLE.md | One row per lifecycle item, with proof or reason |
| scripts/check-lifecycle.mjs | Compares LIFECYCLE.md with FRAMEWORK.md section 8. Project-independent, copied unchanged |
| scripts/licence-audit.mjs, scripts/licence-exceptions.json | Licence audit of the lock file |
| jest.config.js | Coverage limits, used by `npm run test:coverage` |
| .github/workflows/ci.yml | Job test runs the coverage, job traceability runs the lifecycle check, job audit runs the licence audit. No job is added or renamed |

## 3. Test plan

Functional tests: none. This Part changes nothing that a user sees.

Technical tests:

| T-ID | F-ID or NF-ID | Level | Case | Expected |
|---|---|---|---|---|
| T-CI-031 | NF-CI-16 | script | This repository, then a sample with each kind of wrong row | Passes, then fails and names the item |
| T-CI-032 | NF-CI-16 | script | A sample with an open "must" item, with and without `--release` | Fails with it, passes without it |
| T-CI-033 | NF-CI-17 | script | This lock file, then samples with a bad licence, a changed exception and a tool in the app | Passes, then fails and names the package |
| T-CI-034 | NF-CI-18 | config | `jest.config.js` and `ci.yml` | The limits are set and CI runs them |
