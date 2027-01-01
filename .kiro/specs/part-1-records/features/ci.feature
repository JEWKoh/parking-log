Feature: Continuous integration checks
  Repository scripts guard the rules that tests alone cannot.

  @NF-CI-01 @SC-CI-01a
  Scenario: Workflow safety
    When the workflow files are read
    Then each declares read-only permissions and pins every action to a full commit SHA

  @NF-CI-02 @SC-CI-02a
  Scenario: Traceability script
    When the script runs on this repository
    Then it passes
    When a requirement has no test
    Then the script fails and names the requirement

  @NF-CI-03 @SC-CI-03a
  Scenario: APK permission check
    When the script reads a manifest with a blocked permission
    Then it fails
    When the script reads a clean manifest
    Then it passes
    And INTERNET fails only for a release build

  @NF-CI-04 @SC-CI-04a
  Scenario: Dependabot
    When .github/dependabot.yml is read
    Then it lists the npm and github-actions ecosystems, each with one group for version updates and one for security updates
    And it ignores version updates for packages that Expo manages
    And every codeql-action step uses the same commit

  @NF-CI-05 @SC-CI-05a
  Scenario: Native module versions match Expo
    When package-lock.json is compared with Expo's bundledNativeModules.json at every depth
    Then every shared package is inside Expo's range
    And react-native-worklets, react-native-reanimated and react-native-gesture-handler are direct exact dependencies

  @NF-CI-05 @SC-CI-05b
  Scenario: Range check
    When versions are compared with exact, tilde and caret ranges
    Then matches pass and versions outside the range fail

  @NF-CI-06 @SC-CI-06a
  Scenario: APK permission allow list
    When the script reads a manifest with a permission that is not on the allow list
    Then it fails and names the permission
    When the manifest only has removed entries and the package's own dynamic receiver permission
    Then it passes

  @NF-CI-07 @SC-CI-07a
  Scenario: APK application flags
    When the manifest is debuggable, allows cleartext traffic or lacks a backup rule reference
    Then the script fails

  @NF-CI-07 @SC-CI-07b
  Scenario: APK exported components
    When a service, receiver, provider or activity is exported and not on the allow list
    Then the script fails and names it
    When only the launcher activity is exported
    Then the script passes

  @NF-CI-08 @SC-CI-08a
  Scenario: Gradle failure is reported and kept
    When the build job runs Gradle
    Then the full log is uploaded as an artifact
    And a failure prints the "What went wrong" block as an error and keeps Gradle's exit code

  @NF-CI-09 @SC-CI-09a
  Scenario: mobsfscan on the generated project
    When the mobsfscan job runs
    Then it generates the Android project and scans it with a pinned mobsfscan

  @NF-CI-10 @SC-CI-10a
  Scenario: The Maestro flow matches the screens
    When .maestro/main-flow.yaml is read
    Then it starts with a clean launch and every tapped or asserted text or id exists in src
    And it adds a building, chooses a level and a lot, saves, edits, deletes, sets Home and deletes all data, in that order
    And its screenshots are named with MODE
    And it asserts "Open air", scrolls to "3" with centerElement before tapping it, and confirms the delete dialog with the id android:id/button1
    And directly after the launch it waits up to 90 seconds for "No parking saved yet." and then asserts "Parking" and "No parking saved yet."

  @NF-CI-11 @SC-CI-11a
  Scenario: The device check runs on pull requests
    When .github/workflows/device-check.yml is read
    Then it runs on pull_request and workflow_dispatch with read-only permissions
    And it uploads the screenshots with if: always()
    And its Gradle step keeps the exit code, prints the error annotation and uploads the log

  @NF-CI-11 @SC-CI-11c
  Scenario: The device check uses the Nexus 4 profile and turns off Maestro analytics
    When .github/workflows/device-check.yml is read
    Then the emulator step has the profile Nexus 4, 4 cores, 4096M RAM, disabled animations and runs bash scripts/device-check.sh
    And the job device-check sets MAESTRO_CLI_NO_ANALYTICS to "1"
    And the workflow has no continue-on-error and no retry action

  @NF-CI-11 @SC-CI-11d
  Scenario: The device check script hides system error dialogs and saves the device log
    When scripts/device-check.sh is read
    Then it sets hide_error_dialogs to 1 before the first maestro test
    And it starts the app with am start -W, checks pidof and clears the log before each flow run
    And it saves first-start, light and dark logcat files into screenshots

  @NF-CI-11 @SC-CI-11e
  Scenario: The device check script runs both modes and returns the failure
    When scripts/device-check.sh runs with stand-in adb and maestro commands
    Then light and dark both run, even when light fails
    And the app is cleared and given 5 seconds before each flow run
    And the exit code is 1 after any failed install, failed start or failed flow, and 0 when all pass

  @NF-CI-08 @SC-CI-08b
  Scenario: The build job shows the Gradle output live
    When .github/workflows/ci.yml is read
    Then the Gradle step pipes its output through tee and keeps Gradle's exit code

  @NF-CI-11 @SC-CI-11b
  Scenario: The device check shows the Gradle output live
    When .github/workflows/device-check.yml is read
    Then the Gradle step pipes its output through tee and keeps Gradle's exit code

  @NF-CI-12 @SC-CI-12a
  Scenario: The generated MainActivity keeps the recents privacy call
    When .github/workflows/ci.yml is read
    Then the build job greps the generated MainActivity.kt for setRecentsScreenshotEnabled(false) after prebuild

  @NF-CI-13 @SC-CI-13a
  Scenario: The device check updates the Android command-line tools first
    When .github/workflows/device-check.yml is read
    Then the step "Update the Android command-line tools" installs cmdline-tools 19.0 and latest and puts avdmanager on the path
    And it comes before the emulator step
    And it does not compare the sdkmanager version

  @NF-CI-13 @SC-CI-13b
  Scenario: The device check stays optional and keeps its screenshots
    When .github/workflows/device-check.yml is read
    Then no step uses continue-on-error and the job runs on pull_request
    And the screenshots are uploaded as an artifact
