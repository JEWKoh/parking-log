Feature: Architecture of the photos module
  Expo code stays in one adapter file.

  @NF-ARC-03 @SC-ARC-03a
  Scenario: Expo only in the adapter
    Given the same Expo import in the adapter, the service, the rules and the file store
    When ESLint runs
    Then only the adapter passes
