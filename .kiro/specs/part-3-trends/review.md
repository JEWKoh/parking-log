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
- Low: `readScore`, `TEXT_MAX` and `DATE_PATTERN` exist in both `trends/rows.ts` and `parking/expiry-sqlite.ts`, because the trends module may not import the parking module. Kept apart on purpose.
- Unused code: none found (every Part 3 export has a user).

## Not verified
- Emulator, Gradle, Docker and the Maestro Trends steps (CI only). Expiry, chips and the Trends screen on a device. Splash screen.

## Noticed, not changed
- `byNameThenId` in `trends/rules.ts` compares only names, as building names are unique, so the name is slightly misleading.

## Design check (K-3.6.9 to K-3.6.16)

Read with the Hallmark checklist (read only, D-44). SPEC.md and UIUX.md win. Parking list, photo section and viewer, level sheet and the database error screen: no findings.

| Screen | Finding | Fixed or listed | Reason |
|---|---|---|---|
| Trends, week chart | F1: all four corners of a bar were rounded, so the foot was a curve | Fixed (K-3.6.12, T-UI-023) | Top corners only, same `radiusSmall` token |
| Trends, figures, bar counts, building counts | F2: proportional digits shifted when the range changed | Fixed (K-3.6.12, T-UI-024) | `tabular` prop on `AppText`, tabular digits on those numbers only |
| Trends, 8 week chart | F3: columns have a 48 dp minimum width, so 8 bars always scroll sideways | Fixed (K-3.8.4, T-UI-025, T-UI-026) | Narrower columns with the day above the month; opens at the newest week when it scrolls |
| Building sheet (Part 1) | F4: no loading or error state; the empty text and "Set home" showed before the data arrived | Fixed (K-3.6.13, T-BLD-017, T-BLD-018) | UIUX section 5 already says skeleton rows and a plain message with retry, so no behaviour was added beyond that wording |
| Text field (Part 1) | F5: literal font size 16 | Fixed (K-3.6.14, T-UI-014) | Now `type.body.fontSize`, no visual change |
| Zone sheet | F6: a zone is deleted on one tap with no dialog | Fixed (K-3.8.5, T-ZONE-019) | Same dialog as the building delete |
| Building sheet, zone sheet | F7: two filled primary buttons can show together when two editors are open | Listed | Needs a redesign of how rename and add open; not a UIUX rule |
| Add and edit form, split level choice | F8: selected border grows from 1 dp to 2 dp | Listed | Matching the range switch changes a control UIUX describes; cosmetic |

## Review fixes (batch 3.8)
- Required, fixed: the 180-day rule looked only at the last date of the memory, so a building with a recent saved record could lose its usual levels. A saved record now counts as a visit. T-EXP-010 had locked in the wrong result and was corrected; T-EXP-020 is new.
- Fixed: the 8 week chart hid the newest weeks on a phone; a week with no parking had an accent bar; the dots of a card were not under each other; the tab names were small under an empty icon space; a screen reader could skip the loading rows of the building sheet.
