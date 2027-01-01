# Part 5 tasks

## Batch 5.1: Framework version 2 and its checks      Services touched: docs, scripts, CI, tests

Covers: NF-CI-16, NF-CI-17, NF-CI-18
Depends on: Part 4

| Task | Commit type | Description | F-IDs | T-IDs |
|---|---|---|---|---|
| K-5.1.1 | docs | FRAMEWORK.md version 2, LIFECYCLE.md, this folder, SPEC, D-54 to D-56 | NF-CI-16 to 18 | - |
| K-5.1.2 | test | Failing tests for the lifecycle check, the licence audit and the coverage limits | NF-CI-16 to 18 | T-CI-031 to 034 |
| K-5.1.3 | feat | `scripts/check-lifecycle.mjs`, `scripts/licence-audit.mjs` and its exceptions | NF-CI-16, NF-CI-17 | T-CI-031 to 033 |
| K-5.1.4 | ci | Coverage limits and the three CI steps, which make the checks stricter | NF-CI-18 | T-CI-034 |
| K-5.1.5 | docs | README, docs/TESTING.md, PROGRESS.md and review.md | - | - |
