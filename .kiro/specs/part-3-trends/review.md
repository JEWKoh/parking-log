# Review of the Part 3 branch (K-3.5)

Reviewed commit: 4a7e1f0 (`git diff main...HEAD`, about 80 files), read with the code review and security skills. Order: tests, correctness, readability, architecture, security, performance. This file is added in the commit after it.

## Tests judged first
- T-SCORE-013 (changed in FEAT-003): checked by hand against SPEC 10.4. Today is 30 June, so the last 28 days are 3 to 30 June and the 28 days before are 6 May to 2 June. Visits on 1 to 6 June alternate A, B: A is on 1, 3, 5 and B on 2, 4, 6, so each level has 2 visits in the last 28 days and 1 before. Both trends are Up. The new expectation follows the spec; the old "same" did not. Scores 2.05 and 1.64 re-derived with decay 0.8.
- T-TREND-017 (changed in FEAT-003): the spec orders cards Home first, then most recently used. One Level's visit was moved to 12 days ago, so Busy Mall (last use 5 days ago) comes first. The expectation now follows the spec; the building and level data still test the three-line limit.

## Mutation checks (each reverted with git checkout, tree clean after)
1. Expiry keeps the most recent parking: removing the `id <>` clause in `parking/expiry-sqlite.ts` fails T-EXP-003 (sqlite).
2. Trend window: `-TREND_DAYS` instead of `-(TREND_DAYS - 1)` in `trends/rules.ts` fails T-SCORE-009.
3. Chips never fill without a tap: an effect that applies the first chip in `parking-form.tsx` fails T-CHIP-006 and T-CHIP-007.
4. Memory applied on read: `usualLevels([], ...)` in `trends/service.ts` fails 12 tests (T-EXP-007 to 009, T-EXP-011, T-CHIP-004, T-TREND-016, on both repositories).
No mutation survived.

## Findings
- Required, fixed: "Most used buildings" cut a building name at two lines, so an 80-character name at large text was not shown whole. Test first (d68027c), fix (4a7e1f0).
- Checked, no change: no console call or logging in trends or expiry; the trends reader sends constant SELECTs on the query-only connection and has no write function; expiry, memory update and delete are one transaction, oldest first, with a checkpoint after; photo files go after the database change and a missing file is ignored; all rows are validated; no new permission, package or animation (so reduced motion has nothing to respect); no lot number reaches chips or cards; SECURITY.md, README and UIUX.md match the code.
- Interface pass: 48 dp, labels, light and dark tokens and large text are covered by T-UI-020 to T-UI-022 and T-CHIP tests. Skill C (ui-ux-pro-max) could not be cloned and was skipped.

## Not fixed
- Low: with 8 bars at the largest text the chart scrolls sideways from the left, so the bar for today can be off screen. Every bar has a label and a count. Needs a device to judge before adding a scroll to the end.
- Low: `readScore`, `TEXT_MAX` and `DATE_PATTERN` exist in both `trends/rows.ts` and `parking/expiry-sqlite.ts`, because the trends module may not import the parking module. Kept apart on purpose.
- Low: the memory of a building is forgotten 180 days after its last expired visit even if its most recent parking is kept (SPEC limitation).
- Unused code: none found (every Part 3 export has a user).

## Not verified
- Emulator, Gradle, Docker and the Maestro Trends steps (CI only). Expiry, chips and the Trends screen on a device. Splash screen.

## Noticed, not changed
- `byNameThenId` in `trends/rules.ts` compares only names, as building names are unique, so the name is slightly misleading.
