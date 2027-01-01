# Store checklist for the owner

These steps need your accounts, your keys and your repository settings. The build workflows stop at the first missing secret and name it. Nothing here was done or checked from the sandbox that prepared Part 4.

## Missing right now

Repository settings (Settings in GitHub):
- Environment `store` (Settings, Environments, New environment). Add yourself as a required reviewer so a release needs your approval, and limit deployment branches to `main` so a workflow edited on another branch cannot read the secrets.
- Pages source set to GitHub Actions (Settings, Pages, Build and deployment, Source). Without it `pages.yml` fails and the policy link in the app opens a missing page.

The `Store release` workflow asks for the platform. For Android alone you need only the four `ANDROID_` secrets and no Apple account.

Secrets, all in the environment `store` (never as repository secrets), read only by `.github/workflows/store-release.yml`:
- `ANDROID_UPLOAD_KEYSTORE_BASE64`: your upload keystore file, base64 encoded.
- `ANDROID_UPLOAD_KEYSTORE_PASSWORD`: the keystore password.
- `ANDROID_UPLOAD_KEY_ALIAS`: the key alias in that keystore.
- `ANDROID_UPLOAD_KEY_PASSWORD`: the key password.
- `APPLE_CERTIFICATE_P12_BASE64`: your Apple distribution certificate as .p12, base64 encoded.
- `APPLE_CERTIFICATE_PASSWORD`: the password of that .p12.
- `APPLE_PROVISIONING_PROFILE_BASE64`: the App Store provisioning profile, base64 encoded.
- `APPLE_TEAM_ID`: your Apple developer team id.

Also missing: real screenshots (`store/screenshots/README.md`) and every check in `docs/release-tests.md`.

## Steps in order

1. Create a Google Play developer account and an Apple Developer Program account. Both cost money and need identity checks.
2. Make the upload keystore yourself on your own computer (`keytool -genkeypair`). Keep it and its passwords somewhere safe. Never commit it. Nobody else should generate it for you.
3. In Play Console, create the app `io.github.jewkoh.parkinglog` and turn on Play App Signing. The keystore from step 2 is only the upload key.
4. In Apple Developer, create the app id `io.github.jewkoh.parkinglog`, a distribution certificate and an App Store provisioning profile. In App Store Connect, create the app record.
5. Create the environment `store` and add the secrets of the platforms you release. Base64 a file with `base64 -w0 file` (Linux) or `base64 -i file` (macOS).
6. Set the Pages source to GitHub Actions before you merge to `main` (if you merged first, run the `Pages` workflow by hand). Then open `https://jewkoh.github.io/parking-log/privacy/` to check the page loads.
7. Run the manual checks in `docs/release-tests.md` on an emulator or phone and write the real results there.
8. Take real screenshots (`store/screenshots/README.md`) and add them to the store pages. Upload the Play feature graphic from `store/icons/play-feature-1024x500.png` and the icons from `store/icons/`.
9. Run the `Store release` workflow from the Actions tab and choose the platform. Approve the environment when asked. Download the artifacts (`.aab` and `.apk`, and `.ipa` for iOS). The GitHub Release `v<version>` is a draft: publish it only after the checks of step 7 pass. Its apk is signed with the upload key and is for sideloading only, it does not update a copy installed from Play. The `.aab` is checked with the manifest of the `.apk`; the checker does not read the bundle's own manifest. The first run of the iOS signing step may need small fixes, because it could not be tried before.
10. Fill the Play listing and data safety form from `store/listing.md` and `store/data-safety.md`. Fill the App Store listing and App Privacy from `store/listing.md` and `store/app-privacy.md`. Use `https://jewkoh.github.io/parking-log/privacy/` as the privacy policy URL and `https://github.com/JEWKoh/parking-log/issues` as support.
11. Upload the `.aab` to a Play internal testing track and the `.ipa` to TestFlight (Transporter or App Store Connect). A personal Play account created after 13 November 2023 must first run a closed test with at least 12 testers who stay opted in for 14 days in a row, before it can ask for production access. An internal test does not count, so plan for it. Test on real devices.
12. Check the store rules again on the official pages (D-45 lists what was not read) and submit for review yourself. The workflows never submit to a store.

## If a release is bad

1. Stop it. In Play Console, halt the staged rollout of the release. In App Store Connect, pause the phased release, or remove the app from sale if it harms users.
2. Do not try to go back to the older build. A store accepts only a higher build number, and a phone that already ran a newer migration keeps its data in the new form.
3. Fix it on a branch, or revert the commit that caused it, and add a test that fails without the fix. Keep every migration that was released and add a new one if the data needs a change.
4. Raise the version in `package.json`, run `node scripts/check-lifecycle.mjs --release`, then run `Store release` again.
5. Write what happened and how it was found in `docs/LIMITATIONS.md` if it still affects anyone.

Use a staged rollout for every production release, so step 1 is possible.
