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

  @F-DB-10 @SC-DB-10a
  Scenario: An existing damaged copy is not replaced
    Given a damaged copy from an earlier launch and a damaged database
    When the app opens it
    Then E_DB_DAMAGED is reported and the earlier copy is not changed

  @F-DB-10 @SC-DB-10b
  Scenario: A failed copy leaves nothing behind
    Given a damaged database and a copy that fails part way
    When the app opens it
    Then no partial copy remains and a later launch tries again

  @F-DB-10 @SC-DB-10c
  Scenario: The check for an existing copy
    When the copy file is empty, holds tables or cannot be read
    Then the check says no, yes and yes

  @F-DB-11 @SC-DB-11a
  Scenario: Start again is offered for a damaged database
    Given the open failed with E_DB_DAMAGED
    Then the screen shows "Start again" and no "Try again"

  @F-DB-11 @SC-DB-11b
  Scenario: Start again asks first
    Given the damaged-database screen
    When the user taps "Start again" and cancels
    Then nothing is removed
    And the confirmation says the saved parkings on this phone will be removed and cannot be recovered

  @F-DB-11 @SC-DB-11c
  Scenario: Start again after confirmation
    Given a damaged database and a damaged copy
    When the user taps "Start again" and confirms
    Then both are removed, a new empty database is created and the app opens

  @F-DB-11 @SC-DB-11d
  Scenario: Start again cannot remove a file
    Given a damaged database that cannot be removed
    When the user taps "Start again" and confirms
    Then a plain message is shown with "Try again" and the damaged copy is kept

  @F-DB-11 @SC-DB-11e
  Scenario: Start again removes the database but not the copy
    Given a damaged database and a copy that cannot be removed
    When the user taps "Start again" and confirms
    Then a plain message is shown with "Start again" and no "Try again"
    And the app does not open

  @F-DB-11 @SC-DB-11f
  Scenario: Only sidecar files are left
    Given the database file is missing but its -wal and -shm files exist
    When Start again or Delete all my data removes the files
    Then the -journal, -wal and -shm files are removed too

  @F-DB-11 @SC-DB-11g
  Scenario: A file in use is not treated as removed
    Given the database is in use
    When Start again tries to remove it
    Then the failure is reported

  @F-DB-12 @SC-DB-12a
  Scenario: Try again is offered for any other open failure
    Given the open failed for a reason other than damage
    Then the screen shows "Try again" and no "Start again"

  @F-DB-12 @SC-DB-12b
  Scenario: Try again opens the database again
    Given the open failed for a reason other than damage
    When the user taps "Try again" and the open now works
    Then the app opens

  @F-DB-12 @SC-DB-12c
  Scenario: Try again deletes nothing
    Given the open failed for a reason other than damage and a database and copy exist
    When the user taps "Try again" and the open fails again
    Then no file is removed or changed
