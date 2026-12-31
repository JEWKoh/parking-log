# Store checklist for the owner

These steps need your accounts, your keys and your repository settings. The build workflows stop at the first missing secret and name it. Nothing here was done or checked from the sandbox that prepared Part 4.

## Missing right now

Repository settings (Settings in GitHub):
- Environment `store` (Settings, Environments, New environment). Add yourself as a required reviewer so a release needs your approval, and limit deployment branches to `main` so a workflow edited on another branch cannot read the secrets.
- Pages source set to GitHub Actions (Settings, Pages, Build and deployment, Source). Without it `pages.yml` fails and the policy link in the app opens a missing page.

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
5. Create the environment `store` and add the eight secrets above. Base64 a file with `base64 -w0 file` (Linux) or `base64 -i file` (macOS).
6. Set the Pages source to GitHub Actions, merge to `main`, and open `https://jewkoh.github.io/parking-log/privacy/` to check the page loads.
7. Run the manual checks in `docs/release-tests.md` on an emulator or phone and write the real results there.
8. Take real screenshots (`store/screenshots/README.md`) and add them to the store pages.
9. Run the `Store release` workflow from the Actions tab. Approve the environment when asked. Download the `.aab`, `.apk` and `.ipa` artifacts. The GitHub Release `v<version>` is a draft: publish it only after the checks of step 7 pass. Its apk is signed with the upload key and is for sideloading only, it does not update a copy installed from Play. The `.aab` is checked with the manifest of the `.apk`; the checker does not read the bundle's own manifest. The first run of the iOS signing step may need small fixes, because it could not be tried before.
10. Fill the Play listing and data safety form from `store/listing.md` and `store/data-safety.md`. Fill the App Store listing and App Privacy from `store/listing.md` and `store/app-privacy.md`. Use `https://jewkoh.github.io/parking-log/privacy/` as the privacy policy URL and `https://github.com/JEWKoh/parking-log/issues` as support.
11. Upload the `.aab` to a Play internal testing track and the `.ipa` to TestFlight (Transporter or App Store Connect). New personal Play accounts must run a closed test first, see D-45. Test on real devices.
12. Check the store rules again on the official pages (D-45 lists what was not read) and submit for review yourself. The workflows never submit to a store.
