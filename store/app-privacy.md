# App Store privacy answers (App Privacy)

The developer collects no data and shares no data.

A test (T-STORE-030) checks this file against the app config.

## App Store Connect answers

| Question | Answer |
|---|---|
| Do you or your third-party partners collect data from this app? | No. Choose "Data Not Collected" |
| Tracking | No. `NSPrivacyTracking` is false and no tracking domain is listed |
| Third-party SDKs that collect data | None |

## Things to explain

- Backup: the user's iCloud backup may include the app's data. Apple does that under the user's settings. The developer cannot read it.
- Camera: `NSCameraUsageDescription` says "Parking Log uses the camera so you can take a photo of where you parked."
- Photo library, write only: `NSPhotoLibraryAddUsageDescription` says "Parking Log saves the photos you take to your gallery. It never reads your gallery." The read key NSPhotoLibraryUsageDescription is not set (`photosPermission` is false). Choosing a photo uses the system picker, which gives the app only the photo chosen.
- Encryption: `ITSAppUsesNonExemptEncryption` is false. The app does no encryption of its own. The database and files use the phone's own file protection (`NSFileProtectionComplete`).
- Privacy manifest (`ios.privacyManifests` in `app.json`): required-reason entries read from the manifests of react-native, expo-constants, expo-file-system, expo-media-library and expo-system-ui (D-50). No other installed package ships a manifest. `NSPrivacyCollectedDataTypes` is empty.
- Every runtime dependency is listed with a note in `store/data-safety.md`. None is known to send data.
- The privacy policy URL for App Store Connect: `https://jewkoh.github.io/parking-log/privacy/`.
