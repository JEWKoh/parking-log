Feature: Quality checks
  The checks that keep the lifecycle, the licences and the coverage true.

  @NF-CI-16 @SC-CI-16a
  Scenario: The lifecycle file matches the framework and the repository
    Given the lifecycle file of this repository
    When the lifecycle check runs
    Then it passes
    And it fails for a missing, unknown, repeated, empty or false row and names the item

  @NF-CI-16 @SC-CI-16b
  Scenario: A release needs every "must" item
    Given a lifecycle file with an open "must" item
    When the check runs with --release
    Then it fails and names the item
    And without --release it passes

  @NF-CI-17 @SC-CI-17a
  Scenario: Licences
    Given the lock file of this repository
    When the licence audit runs
    Then it passes
    And it fails for a licence that is not allowed, a changed exception and a development tool that became part of the app

  @NF-CI-18 @SC-CI-18a
  Scenario: Coverage limits
    When the test job of CI runs
    Then it measures coverage with a limit for features, shared code and screens
