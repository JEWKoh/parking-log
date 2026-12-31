Feature: Architecture of the trends module
  Module borders and contracts.

  @NF-ARC-04 @SC-ARC-04a
  Scenario: No other feature
    Given imports of parking, buildings and photos in the trends module
    When ESLint runs
    Then each fails and src/shared and its own files pass

  @NF-ARC-04 @SC-ARC-04b
  Scenario: No Expo, no screens, index only
    Given an Expo import, a screen import and an import of a trends file from a screen
    When ESLint runs
    Then each fails and the index passes

  @NF-ARC-05 @SC-ARC-05a
  Scenario: Trends reader
    Then the suite runs on SQLite and on the fake

  @NF-ARC-05 @SC-ARC-05b
  Scenario: Expiry repository
    Then the suite runs on SQLite and on the fake
