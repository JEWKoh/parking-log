Feature: Security of trends and expiry
  The reader cannot write and deleted text is gone.

  @NF-SEC-21 @SC-SEC-21a
  Scenario: Writes are refused
    When a delete, update or insert runs on the read connection
    Then each fails and the data is unchanged
    And the reader has only listVisits and listMemory

  @NF-SEC-21 @SC-SEC-21b
  Scenario: Only SELECT
    Given a building named like SQL
    When the reader runs
    Then every statement starts with SELECT and the table is intact

  @NF-SEC-22 @SC-SEC-22a
  Scenario: Expired record
    Given an expired record with a lot number and a photo name
    When the clean-up has run
    Then neither text is in the files and the kept record is

  @NF-SEC-22 @SC-SEC-22b
  Scenario: Forgotten memory
    Given memory with a level text
    When the building is last visited more than 180 days ago and the clean-up runs
    Then the level text is gone from the files

  @NF-SEC-23 @SC-SEC-23a
  Scenario: Silent
    Given records with secret names
    When trends are read and the clean-up runs
    Then no console function is called

  @NF-SEC-24 @SC-SEC-24a
  Scenario: Allow lists unchanged
    Given the app config and package.json
    Then the permissions are CAMERA and WRITE_EXTERNAL_STORAGE
    And the dependencies are those of Part 2
    And no chart library is installed
