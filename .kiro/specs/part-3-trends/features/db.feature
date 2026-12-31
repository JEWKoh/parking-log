Feature: Migration 3
  The building memory table.

  @F-DB-16 @SC-DB-16a
  Scenario: New database
    Given a new database
    Then user_version is 3
    And building_memory is STRICT with its index
    And the SQL matches SPEC.md

  @F-DB-17 @SC-DB-17a
  Scenario: Upgrade keeps records
    Given a version 2 database with parkings and a photo
    When the app opens it
    Then it is at version 3 and all rows are still there
    And the memory table is empty

  @F-DB-17 @SC-DB-17b
  Scenario: Failure keeps version 2
    Given the second statement fails
    Then version 2 and all tables are as before

  @F-DB-18 @SC-DB-18a
  Scenario: Value checks
    When bad values are inserted
    Then each insert is refused and the good rows stay

  @F-DB-18 @SC-DB-18b
  Scenario: Unique per zone
    Given a level stored with no zone
    Then a second row with no zone and the same level is refused
    And the same level in a zone is allowed once

  @F-DB-18 @SC-DB-18c
  Scenario: Cascades
    When a zone or a building is deleted
    Then its memory rows are deleted

  @F-DB-18 @SC-DB-18d
  Scenario: Zone of another building
    When a row names a zone of another building
    Then it is refused

  @F-DB-19 @SC-DB-19a
  Scenario: Bad rows are refused
    Given rows with a bad score, level, date or Home value
    Then reading them throws
