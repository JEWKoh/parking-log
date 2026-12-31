# Review of the Part 2 branch (K-2.6)

Whole `git diff main` (79 files), read with the code review and security skills. Order: tests, correctness, readability, architecture, security, performance. Reviewed at 89604a4 plus the doc commit that holds this file.

## Mutation checks (each reverted with git checkout, `git status` clean after)
1. Three-photo limit: raising the check in `parking/service.ts` to `MAX_PHOTOS + 1` was NOT caught, because the fake repository throws E_PHOTO_LIMIT too. Added a service test with a lenient repository (K-2.6.3); the same mutation now fails it.
2. Most recent parking: removing the clause in `photos/sqlite-repository.ts` fails T-PHOTO-014. Day boundary: `<=` in the SQL fails T-PHOTO-014; cutoff `-PHOTO_DAYS + 1` in `photos/service.ts` fails T-PHOTO-060.
3. Chosen photo saved to the gallery: adding the save in `choosePhotos` fails T-PHOTO-023, T-PHOTO-029, T-PHOTO-082. Adding `deleteAssetsAsync` to the lint allow list fails T-SEC-035.

## Findings and fixes
- Required, fixed: the empty slot read "Take" and "Choose", SPEC 10.2 says "Take photo" and "Choose photo" (D-36). Test first (K-2.6.1), then the fix (K-2.6.2): wide slot, wrapping labels, 48 dp targets. UIUX 5.2 and D-36 updated.
- Required, fixed: the adapter test failed in about one full run in three on a clean tree (6 tests, mock not shared with the adapter). Without `virtual: true`, 12 full runs passed (K-2.6.4).
- Checked, no change: console and logged paths (none in src, lint rule T-SEC-005); the viewer draws its own cover and the form adds no other sheet; temp files are discarded after the copy is made; a failed save deletes new files (T-PHOTO-044 to 046); an edit removes a photo's file only after the database write (T-PHOTO-047); SECURITY.md, README and the backup rules match the code; no claim of proof.
- Clean-up timer: set up in an effect, cleared on unmount, runs once per mounted list, no background task. No test covers the unmount clear; checked by reading only.

## Not fixed
- Low: clean-up deletes files no row names. A save that writes its files in the same milliseconds could lose them. Needs a first list plus a form save inside the 250 ms window; not reproduced.
- Low: `isPhotoExpired` is used only by T-PHOTO-003. The real boundary is in the SQL and service and is tested (T-PHOTO-014, T-PHOTO-060).
- Risk, needs a device: clean-up clears the picker cache at start, and the pending camera result is read only when the form opens. If Android restarts the app on the list, the held photo may be gone.

## Not verified
- Gradle, merged APK manifest, GitHub Actions, Maestro, camera, picker, gallery save, real re-encode on a device.
