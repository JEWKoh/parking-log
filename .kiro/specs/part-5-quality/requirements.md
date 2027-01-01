# Part 5 requirements: quality

Source of truth for contracts, limits and constants is SPEC.md. The working method is FRAMEWORK.md version 2. This Part changes no screen and no data of the app.

The ID format is the one written at the top of `.kiro/specs/part-4-store/requirements.md`. Test IDs of this Part start at T-CI-031.

### NF-CI-16: The lifecycle is complete and true   (Part 5)

- R1. LIFECYCLE.md SHALL hold exactly one row for every item of FRAMEWORK.md section 8, with the status done, not needed or open.
- R2. WHEN an item is missing, unknown, listed twice, without proof or reason, or names a path or T-ID that does not exist THE check SHALL fail and name the item.
- R3. IF an item marked "must" is "not needed" THEN THE check SHALL fail. WITH `--release` THE check SHALL also fail while such an item is open.

Scenarios: SC-CI-16a, SC-CI-16b
Tests: T-CI-031, T-CI-032

### NF-CI-17: Every package has an allowed licence   (Part 5)

- R1. THE audit SHALL read every direct and transitive package of `package-lock.json` and fail on a licence that is neither allowed nor recorded in `scripts/licence-exceptions.json` (D-55).
- R2. WHEN the licence of a recorded exception changes, or a development-only exception becomes part of the app, THE audit SHALL fail.

Scenarios: SC-CI-17a
Tests: T-CI-033

### NF-CI-18: Coverage has a lower limit   (Part 5)

- R1. THE test job SHALL measure coverage and fail below these line limits: `src/features` 90 percent, `src/shared` 80 percent, `src/screens` 70 percent (D-56).

Scenarios: SC-CI-18a
Tests: T-CI-034
