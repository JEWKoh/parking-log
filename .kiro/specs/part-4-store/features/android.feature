Feature: Android build rules
  Edge to edge, large screens, version numbers, target level and the package check.

  @F-STORE-02 @SC-STORE-02a
  Scenario: Edge to edge stays on
    When the app config is read
    Then edge to edge is not turned off

  @F-STORE-02 @SC-STORE-02b
  Scenario: Insets are applied
    Given the insets are 24 at the top and 48 at the bottom
    When a screen opens
    Then its content starts below 24 and ends above 48

  @F-STORE-03 @SC-STORE-03a
  Scenario: Orientation is free on Android and iPhone only on iOS
    When the app config is read
    Then the orientation is default and supportsTablet is false

  @F-STORE-03 @SC-STORE-03b
  Scenario: A tablet shows a phone layout
    Given the window is 1000 dp wide
    When a screen opens
    Then its content is 640 dp wide and centred

  @F-STORE-03 @SC-STORE-03c
  Scenario: Split screen and landscape
    Given the window is 320 dp wide or 360 dp high
    When the form opens
    Then it scrolls to the Save button and no button is cut off

  @F-STORE-04 @SC-STORE-04a
  Scenario: Version name from package.json
    Then the config version equals the package.json version and is semver

  @F-STORE-04 @SC-STORE-04b
  Scenario: Version code from the build number
    Given STORE_BUILD_NUMBER is 42
    When the config is built
    Then versionCode is 42 and buildNumber is "42"

  @F-STORE-04 @SC-STORE-04c
  Scenario: Missing or invalid build number
    Given STORE_BUILD_NUMBER is not set
    Then versionCode is 1
    And a value of 0, 2100000001 or "x" stops the config with a message

  @F-STORE-05 @SC-STORE-05a
  Scenario: Target level and shrinking
    When the app config is read
    Then targetSdkVersion and compileSdkVersion are 36 or higher and shrinking is on

  @F-STORE-06 @SC-STORE-06a
  Scenario: Low target level
    Given a package with targetSdk 35
    When the package check runs
    Then it fails and names the rule

  @F-STORE-06 @SC-STORE-06b
  Scenario: Library not aligned to 16 KB
    Given a package with a native library aligned to 4 KB
    When the package check runs
    Then it fails and names the library

  @F-STORE-06 @SC-STORE-06c
  Scenario: Permission outside the list
    Given a package with INTERNET or an unlisted permission
    When the package check runs
    Then it fails and names the permission

  @F-STORE-06 @SC-STORE-06d
  Scenario: Version missing
    Given a package with a version name that is not semver or no version code
    When the package check runs
    Then it fails

  @F-STORE-06 @SC-STORE-06f
  Scenario: Storage permission without a maximum SDK
    Given a package with WRITE_EXTERNAL_STORAGE and no maxSdkVersion of 32
    When the package check runs
    Then it fails and names the permission

  @F-STORE-06 @SC-STORE-06e
  Scenario: Good package and size limit
    Given a good sample
    Then the check passes
    And an apk above 112 MB fails
    And an aab above 76 MB fails
    And an apk of 100 MB passes

  @F-STORE-06 @SC-STORE-06g
  Scenario: Size is shown
    Given an apk above 112 MB or an aab above 76 MB
    When the package check runs
    Then the size rule line gives the measured size in MB with one decimal and the limit of its file type
