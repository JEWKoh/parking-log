# Part 4 review (K-4.4.2)

Read: the full `git diff main` (53 files), with the skills code-review-and-quality (five axes) and security-and-hardening (threat model, secrets, supply chain, personal data, destructive operations).

## Checks that ran

- `npm run lint`, `npm run typecheck`, `npm test` (58 suites) and `npm run traceability` pass after the fixes.
- Mutation 1: POLICY_URL changed to `http://`. T-STORE-035 failed. Restored.
- Mutation 2: one DiskSpace reason removed from the iOS privacy manifest in `app.json`. T-STORE-019 failed. Restored.
- Mutation 3: TARGET_SDK_MIN in `scripts/check-store-package.mjs` lowered to 30. T-STORE-013 failed. Restored.

## Findings fixed

- Required, correctness of a public statement: the policy page and listing said photos go after 30 days and records after 60, but the most recent parking and its photos are always kept (SECURITY section 3). Both now say so, and the page says deletion happens when the app opens.
- Required, error handling: `Linking.openURL` can reject when no browser exists, and the rejection was unhandled. It is caught now (test first, T-STORE-034 second case).
- Required, secrets: a workflow edited on another branch could run in the environment `store`. STORE-CHECKLIST.md now says to limit deployment branches to `main`.
- Test fixes found while writing: the Pages artifact had to hold the page under `/privacy/` (POLICY_URL), so `pages.yml` copies it there.
- Deviation: iOS deployment target is 16.4, not 15.1, because Expo SDK 58 podspecs require 16.4 (D-50). compileSdk is 37, the React Native default.

## Noticed, not changed
- `check-store-package.mjs` does not check `maxSdkVersion` of WRITE_EXTERNAL_STORAGE. `check-apk-permissions.mjs` does.
- The iOS signing steps (keychain, manual signing overrides, export options) and the SBOM and release commands have never run and may need edits on the first run.
- A manifest is passed once for all packages of a run, so an `.aab` is checked by the manifest of the `.apk`.
- iOS has no system switch against network use. The no-network claim there rests on the lint rule and the code.
- The Maestro flow has no step for the policy line, because it leaves the app for a browser and cannot be run reliably.
- "The Floor" is not defined in the repository. The page follows UIUX.md: system font, its light and dark colours, no image or script.

## Not verified
Run on GitHub (run 53008043254 on 2af218a): `store-check` android (package check: apk 92.9 MB, aab 63.1 MB, limits 112 MB and 76 MB; target level, 16 KB alignment, permissions and version rules passed), `store-check` ios (attempt 1 cancelled after 15 minutes with no runner, attempt 2 passed), the nine required checks and device-check. Run 52997236652 on d6f022f failed only on the old 60 MB size rule (D-53).
Not verified: `store-release`, `pages`, iOS signing with a real profile, the SBOM and release steps, the policy page in a browser, store limits of Apple and Google categories, and all nine release checks (docs/release-tests.md). No store screenshot exists.

## Review round 2 (9 findings)

- Fixed: 1 (iOS and policy wording, D-51), 2 ("None known"), 3 (backup note matches SECURITY), 4 (draft release), 5 (version check moves to `check-secrets`), 6 (notes say sideload only), 9 (`run_number * 100 + run_attempt`), 8 in part (`maxSdkVersion` rule added).
- 7 (iOS signing): fixed in batch 4.6 (D-52). It has not run with a real profile.
- Not fixed, 8 (aab manifest): `apkanalyzer manifest print` cannot read a bundle manifest (binary). The checklist now says the aab is checked with the apk manifest.
- Not fixed, secrets notes in the review text (p12 on the command line, `-A`, artifacts): left as they are, the runner is single use and these were not listed as issues.

## Batch 4.6
- Fixed: a release needed the Apple secrets even for Android alone; the profile on the command line reached the Pods targets; the Play feature graphic was missing; the runbook expected photos to come back from the cloud backup; the store rules that can be read are now read (D-45).
