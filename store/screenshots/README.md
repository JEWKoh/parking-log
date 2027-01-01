# Screenshots

Real screenshots only, taken from the built app. There are no mock-ups here, and none may be added.

## Missing

All of them. No screenshot has been taken: the sandbox that prepared this folder has no emulator, no Gradle and no Xcode, so the app was never started. The screenshots are not done.

## How to get real ones

1. The `device-check` workflow (`.github/workflows/device-check.yml`) starts an emulator, installs the release build, runs `.maestro/main-flow.yaml` and uploads `screenshots/<mode>-<step>.png` for light and dark. Run it by hand from the Actions tab and download the artifact.
2. Pick the screens that show the app best: empty state, new parking, list, Trends, building list. Use light mode for the first and dark for one more.
3. Copy the chosen files here. Check their size (below) and that they show no personal data.

## Sizes

- Google Play phone screenshots: 2 to 8 files, PNG (24 bit, no alpha) or JPEG, each side 320 to 3840 px, long side at most 2.3 times the short side. For store recommendations: at least 4 files, 1080 px or wider, 9:16 portrait (D-45).
- App Store: iPhone 6.9 inch, 1320 by 2868 or 1290 by 2796 px, PNG or JPEG with no alpha, 1 to 10 files (not read on Apple's page, D-45). The iOS app has not run on a device or simulator, so these can only come from a Mac with Xcode.
- A test (T-STORE-037) checks each PNG in this folder for the Play size rule and for no alpha.
