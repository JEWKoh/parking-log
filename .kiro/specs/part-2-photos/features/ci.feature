Feature: Photo packages
  Native packages match the Expo SDK.

  @NF-CI-14 @SC-CI-14a
  Scenario: Exact versions and lock
    Given package.json and the lock file
    Then each photo package is exact, inside Expo's range and locked at that version
