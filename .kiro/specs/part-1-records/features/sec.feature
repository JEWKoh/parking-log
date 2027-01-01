Feature: Security basics
  The app has no network and treats every input as untrusted.

  @NF-SEC-01 @SC-SEC-01a
  Scenario: SQL text is plain text
    When the lot number "'; DROP TABLE parking; --" is saved
    Then it is read back unchanged and the parking table still exists

  @NF-SEC-02 @SC-SEC-02a
  Scenario: A deleted parking leaves no text
    Given a parking with the lot "ZEBRA-LOT-9917" is saved
    When it is deleted and the write connection checkpoints
    Then the text is not in the database file or the -wal file

  @NF-SEC-02 @SC-SEC-02b
  Scenario: A deleted building leaves no text
    Given a building and a zone with unique names are saved
    When the building is deleted and the write connection checkpoints
    Then neither name is in the database file or the -wal file

  @NF-SEC-02 @SC-SEC-02c
  Scenario: Delete all leaves no text
    Given a building, a zone and a parking with unique texts are saved
    When all data is deleted
    Then none of those texts is in the database file or the -wal file

  @NF-SEC-03 @SC-SEC-03a
  Scenario: No parking details in the console
    When the user adds, edits and deletes a parking
    Then no console call contains the building, zone, level or lot text

  @NF-SEC-03 @SC-SEC-03b
  Scenario: Console calls fail lint
    Given a source file in src that calls console.log
    When ESLint runs
    Then it reports an error

  @NF-SEC-04 @SC-SEC-04a
  Scenario: A link cannot fill the form
    When a link opens the add screen with a building, level and lot in the query
    Then the form stays empty and nothing is saved

  @NF-SEC-04 @SC-SEC-04b
  Scenario: A bad route parameter
    When the edit screen opens with an id that is not valid or not saved
    Then a plain not-found screen is shown

  @NF-SEC-05 @SC-SEC-05a
  Scenario: Network APIs fail lint
    Given source files in src that use fetch, XMLHttpRequest or WebSocket
    When ESLint runs
    Then each file has an error

  @NF-SEC-05 @SC-SEC-05b
  Scenario: expo-sqlite outside the db folder fails lint
    Given a screen and a service that import expo-sqlite
    When ESLint runs
    Then each file has an error, and a file in src/shared/db does not

  @NF-SEC-05 @SC-SEC-05c
  Scenario: Built SQL fails lint
    Given repository code that builds SQL with a template, a concatenation or a raw exec
    When ESLint runs
    Then each example has an error, and constant SQL with bound values does not

  @NF-SEC-05 @SC-SEC-05d
  Scenario: expo-media-library fails lint
    Given a source file that imports expo-media-library
    When ESLint runs
    Then it reports an error

  @NF-SEC-06 @SC-SEC-06a
  Scenario: Blocked permissions
    When the Android config is built for a release
    Then blockedPermissions holds the 12 listed permissions with the android.permission. prefix
    And no permission is allowed in Part 1

  @NF-SEC-06 @SC-SEC-06b
  Scenario: INTERNET follows the build type
    When the config is built for a release and for a local development build
    Then INTERNET is blocked in the release and not blocked in the development build

  @NF-SEC-07 @SC-SEC-07a
  Scenario: Data extraction rules
    When the data extraction rules are generated
    Then cloud backup includes only files/SQLite and requires encryption capability

  @NF-SEC-07 @SC-SEC-07b
  Scenario: Full backup content
    When the full backup content rules are generated
    Then they require clientSideEncryption and the device transfer includes the database and the photos

  @NF-SEC-07 @SC-SEC-07c
  Scenario: No iOS file sharing
    When the iOS config is built
    Then no file sharing key is present

  @NF-SEC-08 @SC-SEC-08a
  Scenario: Only the launcher is exported
    Given a manifest with three activities
    When the manifest is hardened
    Then only the launcher activity is exported and cleartext traffic is off

  @NF-SEC-08 @SC-SEC-08b
  Scenario: Shrinking and data protection
    When the config is built
    Then code shrinking is on for release and iOS data protection is Complete and tablets are off

  @NF-SEC-09 @SC-SEC-09a
  Scenario: Exact versions
    When package.json is read
    Then every dependency version is exact and package-lock.json exists
    And every override is exact at any depth and is the version in package-lock.json

  @NF-SEC-09 @SC-SEC-09b
  Scenario: No tracking packages
    When all dependency names are checked
    Then none matches the analytics, advertising or crash-reporting deny list

  @NF-SEC-10 @SC-SEC-10a
  Scenario: Plain errors
    When each error code is turned into a message
    Then the message has no SQL, path, stack or technical word
    And an unknown failure on the form shows a generic plain message

  @NF-SEC-10 @SC-SEC-10b
  Scenario: Neutral app switcher
    When the app state becomes inactive or background
    Then a neutral cover hides the content
    When the app state becomes active
    Then the cover is gone

  @NF-SEC-11 @SC-SEC-11a
  Scenario: Unused default permissions are removed
    When the Android config is built for a release and for a development build
    Then VIBRATE and WRITE_EXTERNAL_STORAGE are blocked in both

  @NF-SEC-12 @SC-SEC-12a
  Scenario: An open list is covered in the app switcher
    Given the building list is open
    When the app state becomes inactive or background
    Then the neutral cover is shown above the list
    When the app state becomes active
    Then the cover over the list is gone

  @NF-SEC-13 @SC-SEC-13a
  Scenario: The Android recents screenshot is switched off without blocking screenshots
    When the config plugin changes MainActivity, once or twice
    Then onCreate calls setRecentsScreenshotEnabled(false) once, only when SDK_INT is TIRAMISU or higher
    And FLAG_SECURE appears nowhere in the plugin output

  @NF-SEC-13 @SC-SEC-13b
  Scenario: The launcher activity has an empty task affinity
    When the manifest is hardened
    Then the launcher activity has android:taskAffinity set to an empty string
