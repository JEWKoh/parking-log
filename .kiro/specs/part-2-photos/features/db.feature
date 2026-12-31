Feature: Photo table
  Migration 2 adds the photo table and keeps every record.

  @F-DB-13 @SC-DB-13a
  Scenario: A new database
    Given no database file
    When the app opens it
    Then user_version is 2 and the photo table and index exist

  @F-DB-13 @SC-DB-13b
  Scenario: Upgrade from migration 1
    Given a database at user_version 1 with a building, a zone and two parkings
    When the app opens it
    Then user_version is 2 and every record is still there
    And the photo table is empty

  @F-DB-14 @SC-DB-14a
  Scenario: A failing migration 2
    Given a database at user_version 1 with records
    When migration 2 fails on its second statement
    Then user_version is 1, the records are there and the photo table does not exist

  @F-DB-15 @SC-DB-15a
  Scenario: Constraints and cascade
    When bad photo rows are inserted
    Then each is refused
    When the parking is deleted
    Then its photo rows are gone
