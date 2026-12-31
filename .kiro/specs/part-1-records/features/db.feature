Feature: Local database
  All records live in one SQLite file that enforces its own rules.

  @F-DB-01 @SC-DB-01a
  Scenario: Migration 1 on a new database
    Given no database file exists
    When the app opens the database
    Then the tables building, building_zone and parking and their indexes exist
    And user_version is 1

  @F-DB-01 @SC-DB-01b
  Scenario: An up-to-date database runs nothing
    Given a database at user_version 1 with a saved building
    When the app opens it again
    Then no migration statement runs and the building is still there

  @F-DB-02 @SC-DB-02a
  Scenario: A failing migration keeps old data
    Given a database at user_version 1 with a saved building
    When a migration 2 fails on its second statement
    Then user_version is 1, the building is there and the new table does not exist
    And the message shows no SQL

  @F-DB-03 @SC-DB-03a
  Scenario: Every connection enforces foreign keys
    When the write and the read connection are open
    Then both report foreign_keys 1 and trusted_schema 0

  @F-DB-03 @SC-DB-03b
  Scenario: The write connection overwrites deleted content
    When the write connection is open
    Then it reports secure_delete 1

  @F-DB-04 @SC-DB-04a
  Scenario: The read connection cannot write
    When an insert is sent on the read connection
    Then it fails and no row is added

  @F-DB-05 @SC-DB-05a
  Scenario: STRICT tables
    When the table list is read
    Then every app table is STRICT
    And a text value in an integer column is refused

  @F-DB-05 @SC-DB-05b
  Scenario: CHECK constraints
    When rows with untrimmed, over-long or badly dated values are inserted
    Then the database refuses each of them

  @F-DB-06 @SC-DB-06a
  Scenario: Damaged file
    Given a database file with damaged pages
    When the app opens it
    Then a copy of the file is kept, E_DB_DAMAGED is reported and the original is not changed

  @F-DB-07 @SC-DB-07a
  Scenario: Several rows change together
    When a change of two rows fails on the second row
    Then the first row is not saved either

  @F-DB-08 @SC-DB-08a
  Scenario: Rows are parsed before use
    When a row has a number where text is expected or a lot number of 21 characters
    Then the row parser rejects it

  @F-DB-06 @SC-DB-06b
  Scenario: An open failure is not damage
    Given the database cannot be opened for a reason other than quick_check
    When the app opens it
    Then that error is reported, no copy is made and E_DB_DAMAGED is not used

  @F-DB-06 @SC-DB-06c
  Scenario: The copy fails
    Given a damaged file whose copy cannot be made
    When the app opens it
    Then the message says no copy was kept and nothing was deleted

  @F-DB-09 @SC-DB-09a
  Scenario: The read connection fails to open
    When the write connection is open and the read connection cannot be opened
    Then the write connection is closed

  @F-DB-09 @SC-DB-09b
  Scenario: The write settings fail
    When the write connection is open and its settings fail
    Then the write connection is closed
