Feature: Security and privacy for photos
  Photos are untrusted input, carry no location, and never touch the gallery beyond one save.

  @NF-SEC-14 @SC-SEC-14a
  Scenario: stripMetadata removes Exif with GPS
    Given a JPEG with an Exif segment holding GPS text
    When metadata is stripped
    Then no GPS or Exif text is left and the picture data is kept

  @NF-SEC-14 @SC-SEC-14b
  Scenario: stripMetadata refuses non-JPEG bytes
    When bytes that are not a JPEG are stripped
    Then E_IMAGE is thrown

  @NF-SEC-14 @SC-SEC-14c
  Scenario: The saved copy has no GPS
    Given the image processor leaves GPS in
    When the user takes a photo
    Then the app copy has no GPS or Exif text

  @NF-SEC-14 @SC-SEC-14d
  Scenario: A non-JPEG result is refused
    Given the processor returns bytes that are not a JPEG
    When the user takes a photo
    Then the answer is E_IMAGE

  @NF-SEC-15 @SC-SEC-15a
  Scenario: Temporary files after the app copy
    When photos are taken and chosen
    Then every temporary file is deleted

  @NF-SEC-15 @SC-SEC-15b
  Scenario: Leftovers on open
    When clean-up runs
    Then leftover temporary files are cleared

  @NF-SEC-16 @SC-SEC-16a
  Scenario: Config permissions and blocked list
    Given the app configuration for a release and a development build
    Then the permissions are CAMERA and WRITE_EXTERNAL_STORAGE
    And every other permission stays blocked

  @NF-SEC-16 @SC-SEC-16b
  Scenario: The SDK 32 limit in the manifest
    Given a manifest with both permissions
    When it is hardened
    Then WRITE_EXTERNAL_STORAGE has maxSdkVersion 32 and CAMERA has no limit

  @NF-SEC-16 @SC-SEC-16c
  Scenario: Plugin options
    Given the app configuration
    Then the image picker has no microphone and the media library asks to save only

  @NF-SEC-16 @SC-SEC-16d
  Scenario: The APK allow list
    Given built manifests
    When the APK check runs
    Then CAMERA and WRITE_EXTERNAL_STORAGE up to SDK 32 pass
    And WRITE_EXTERNAL_STORAGE without the limit and every other permission fail

  @NF-SEC-17 @SC-SEC-17a
  Scenario: Two functions and no destructive call
    Given the gallery adapter
    Then it has exactly pickPhotos and savePhoto
    And across picking and saving no delete, album, edit or list function is called

  @NF-SEC-18 @SC-SEC-18a
  Scenario: Allowed only in the adapter
    Given the same import in the adapter, a service, a screen and shared code
    When ESLint runs
    Then only the adapter passes

  @NF-SEC-18 @SC-SEC-18b
  Scenario: Only the write-only functions
    Given imports of each forbidden function, a namespace and a default import in the adapter
    When ESLint runs
    Then each fails and the three allowed names pass

  @NF-SEC-18 @SC-SEC-18c
  Scenario: No forbidden name in src
    When every source file is scanned
    Then none names a delete, album, edit or list function

  @NF-SEC-19 @SC-SEC-19a
  Scenario: The name rule
    Then generated names pass and names with paths, spaces, other extensions or over 64 characters fail

  @NF-SEC-19 @SC-SEC-19b
  Scenario: The store refuses bad names
    When a bad name is written, read or removed
    Then E_VALIDATION is thrown and no file is touched

  @NF-SEC-19 @SC-SEC-19c
  Scenario: A bad row is refused
    When a photo row has a path as file name, a bad position or a bad date
    Then parsing it throws

  @NF-SEC-20 @SC-SEC-20a
  Scenario: The viewer cover
    Given the photo viewer is open
    When the app becomes inactive or goes to the background
    Then the cover shows
    When the app is active again
    Then the cover is gone
