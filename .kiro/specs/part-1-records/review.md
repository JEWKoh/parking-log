# Review of the Part 1 branch

Reviewed the whole diff against main with the code-review-and-quality and security-and-hardening skills, tests first. Nothing was run on a device, an emulator, Gradle or GitHub Actions.

## Tests
- 159 tests in 16 suites. Contract suites run the SQLite repository (node:sqlite) and the fake through the same cases.
- Four test bugs were fixed earlier in separate `fix(test)` commits, with no assertion weakened.
- No `skip` or `only`. The traceability script lists 63 requirements, 131 scenarios and 131 test IDs.

## Mutation check
Each break was made in the source, `npx jest` was run, then `git checkout -- src` restored it (tree clean afterwards).

| Rule | Break | Result |
|---|---|---|
| Duplicate building name rejected | removed `UNIQUE` from the building name column | 3 tests failed |
| Read connection is read only | removed `PRAGMA query_only = ON` | 1 test failed |
| Zone required only when the building has zones | forced the zone check off | 14 tests failed |

Mutation note: T-DB-006 is the only test that fails when `query_only` is removed, so that rule has one line of defence.

## Findings
- Required, fixed: SECURITY.md named tests by requirement ID and claimed an SBOM and a CI APK check as met. Every "met" line now names a test that exists and passes. SBOM is "not met yet: Part 4". Network, PLATFORM-3, STORAGE-1 and CODE-3 are "partly" or "met in the app, CI check not yet run".
- Required, fixed: `src/screens` held the screens while SPEC.md said `src/app` is screens that render only. Expo Router makes every file under `src/app` a route, so shared parts cannot live there. SPEC.md and design.md now list `src/screens`. The lint rule already treats `app` and `screens` alike. No code moved.
- Required, fixed: CodeQL normally needs `security-events: write`, which T-CI-001 forbids. It runs with `upload: never` and keeps a SARIF artifact (D-24).
- Recorded as a gap: the damaged-database copy is not removed by Delete all my data (SECURITY.md section 5).
- Dead code: `tsc --noUnusedLocals --noUnusedParameters` is clean. A scan found only exported types and constants used inside their own file; left as they are.
- No Critical finding.

## CI files
Written and parsed with `yaml.safe_load`. They have not run. Actions are pinned to full SHAs looked up through api.github.com (annotated tags dereferenced). The APK manifest step uses `apkanalyzer` from the runner's Android command-line tools, and its path is unverified. The Maestro flow labels follow `src/screens` and may need changes on first run.

## Noticed, not changed
- Several exported types in `src/shared` are used only in their own file.
- `README.md` says records are not deleted automatically yet; that arrives later.
- Maestro `${MODE}` in the flow name is untested against Maestro 2.14.0.
## Second review
- Fixed: busy checkpoint is retried then reported (T-DATA-005/006); only a failed or corrupt quick_check is E_DB_DAMAGED and the message says when no copy was made (T-DB-012/013); failed opens close the write connection (T-DB-014/015); add as Home is one transaction (T-HOME-008); shape checks run first (T-PARK-021).
- Not fixed, copy replaced each launch and no reset from the failed screen: needs a file check or a new reset screen, which is new behaviour. The gap stays in SECURITY.md section 5.
- Not fixed, date shape still checks with the date window: one field, only the first message differs.
- Not fixed, left for a later Part: sheet load errors, form state after delete all, `exported` on non-activities, mobsfscan on the generated project, Maestro checksum, `eslint .` on root JS files, `globalThis.fetch`, computed `db['run']`, plain `run` inside an open transaction (no caller does it).
