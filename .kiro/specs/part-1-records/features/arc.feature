Feature: Architecture rules
  Modules keep strict borders that lint enforces.

  @NF-ARC-01 @SC-ARC-01a
  Scenario: Module internals are private
    Given a file in one feature module that imports another module's internal file
    When ESLint runs
    Then it reports an error, and an import through the module index does not

  @NF-ARC-01 @SC-ARC-01b
  Scenario: Layers stay apart
    Given a service that imports an Expo package and a screen that imports a repository
    When ESLint runs
    Then each example has an error

  @NF-ARC-02 @SC-ARC-02a
  Scenario: Buildings contract on two implementations
    When the buildings contract suite runs
    Then it runs on the SQLite repository and on the fake

  @NF-ARC-02 @SC-ARC-02b
  Scenario: Parking contract on two implementations
    When the parking contract suite runs
    Then it runs on the SQLite repository and on the fake
