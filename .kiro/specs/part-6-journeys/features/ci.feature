@part6 @area-ci
Feature: The end-to-end flows and their scripts

  @NF-CI-19 @SC-CI-19a
  Scenario: Every flow is replayed on the real screens
    When the tests run in Node
    Then every flow in .maestro passes from its first step to its last

  @NF-CI-19 @SC-CI-19b
  Scenario: The replay is strict
    Given a flow with a text that is not shown or a tap that fits two controls
    When it is replayed
    Then it fails and names the step

  @NF-CI-19 @SC-CI-19c
  Scenario: Journeys and flows belong together
    When UIUX.md section 10 is compared with .maestro
    Then every journey has one flow and every flow has its own T-ID

  @NF-CI-20 @SC-CI-20a
  Scenario: The device script runs everything and reports each failure
    When scripts/device-journeys.sh runs with stand-in adb and maestro commands
    Then every flow runs once, a failed one is named with its failed step, and the exit code is 1
    And a landscape flow with a picture in portrait counts as failed

  @NF-CI-20 @SC-CI-20b
  Scenario: The test data is right
    When scripts/make-device-data.mjs runs
    Then it writes a database of the first version, one with 600 parkings, and 300 photo names

  @NF-CI-20 @SC-CI-20c
  Scenario: The workflow runs the journeys on a second emulator
    When .github/workflows/device-check.yml is read
    Then a second emulator step runs scripts/device-journeys.sh, also after a failed main flow
