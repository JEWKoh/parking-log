# Part 5 review: FRAMEWORK.md section 4 (quality checks)

Each mutation was made by hand, `npx jest tests/scripts/quality-checks.test.ts` was run, and the file was restored with `git checkout`. `git status` showed only the docs changes afterwards.

## Mutation checks
| # | Change | Result |
|---|---|---|
| 1 | `scripts/check-lifecycle.mjs`: removed the line that reports "path does not exist" | T-CI-031 failed (sample row with `docs/NONE.md`). The other 3 tests passed |
| 2 | `scripts/licence-audit.mjs`: `atom() && value` changed to `atom() \|\| value`, so AND passes with one allowed side | T-CI-033 failed (`MIT AND GPL-3.0`). The other 3 tests passed |
| 3 | `jest.config.js`: `src/features` limit 90 changed to 85 | T-CI-034 failed (limit at least 90). The other 3 tests passed |

Every mutation was caught. No test was added.

## LIFECYCLE.md rows marked "done"
All 37 rows were opened. Every path, T-ID and link is checked by `npm run lifecycle`. I also compared each proof with the words of its item in FRAMEWORK.md section 8.
- L-REV-03 changed to open. Item: design review of every screen, on a small size and in each theme. Missing: no review says anyone looked at the light and dark screenshots or at a small screen, and Part 4 has no design check. The 320 dp tests are automated and are not a design review.
- L-OPS-04 changed to open. Item: how a failure in use is noticed. Missing: the row claimed that the stores report crashes. The app is not published, so no store report exists, and nobody is told of a failure.
- L-REV-01 now also names this file.
- Not changed, weaker than the others: L-DES-04 (T-UI-005 proves only the tokens; UIUX.md holds the states) and L-BLD-02 (the commit order is shown by the link and by this Part, not by a script).
- No row changed from "open" to "done".

## Result
Lifecycle: 47 items, 35 done, 1 not needed, 11 open. `--release` still names only L-TST-02, L-TST-03 and L-TST-07.
