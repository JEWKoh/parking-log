Feature: Record expiry and memory
  Records older than 60 days move into a memory of scores.

  @F-EXP-01 @SC-EXP-01a
  Scenario: Day 60 and day 61
    Given records 61, 60 and 0 days old
    When the clean-up runs
    Then only the record of day 61 is removed

  @F-EXP-01 @SC-EXP-01b
  Scenario: Across a year end
    Given today is 15 February
    Then 16 December is removed and 17 December stays

  @F-EXP-02 @SC-EXP-02a
  Scenario: Kept when old
    Given three records all older than 60 days
    When the clean-up runs
    Then only the newest is kept

  @F-EXP-03 @SC-EXP-03a
  Scenario: Oldest first
    Given expired records inserted newest first
    Then they are applied oldest first
    And the memory equals the scores from that order

  @F-EXP-03 @SC-EXP-03b
  Scenario: A failure halfway
    Given the third record fails
    Then no record is removed and no memory is written

  @F-EXP-03 @SC-EXP-03c
  Scenario: A failing clean-up keeps the files
    Given the clean-up fails
    Then the photo files and the cards are unchanged

  @F-EXP-04 @SC-EXP-04a
  Scenario: Service level
    Given eight records, five of them old
    When the old ones expire
    Then the card is the same

  @F-EXP-04 @SC-EXP-04b
  Scenario: Repository level
    Given the same data on SQLite and on the fake
    Then the memory plus the remaining records give the same lines

  @F-EXP-05 @SC-EXP-05a
  Scenario: Edit
    Given a card from memory plus one record
    When the record's level is changed
    Then the card shows the new level first

  @F-EXP-05 @SC-EXP-05b
  Scenario: Delete
    When the record is deleted
    Then the card shows only the memory

  @F-EXP-06 @SC-EXP-06a
  Scenario: Day 180 and day 181
    Given buildings last visited 181 and 180 days ago
    When the old memory is forgotten
    Then the first building loses all its memory and the second keeps all of it

  @F-EXP-06 @SC-EXP-06c
  Scenario: A saved record is a visit
    Given a building whose memory is 300 days old and a saved record there from 2 days ago
    When the old memory is forgotten
    Then the building keeps its memory

  @F-EXP-06 @SC-EXP-06b
  Scenario: Building deleted
    Given a building with memory and no record
    When it is deleted
    Then its memory is gone

  @F-EXP-07 @SC-EXP-07a
  Scenario: Database first
    Given an expired record with two photos
    When the clean-up runs
    Then the record is gone before the first file is removed

  @F-EXP-07 @SC-EXP-07b
  Scenario: A stuck file
    Given one file cannot be removed
    Then the clean-up still finishes and the other file goes

  @F-EXP-07 @SC-EXP-07c
  Scenario: Rows and names
    Given an expired record with two photos
    Then its photo rows are gone and the names are returned

  @F-EXP-08 @SC-EXP-08a
  Scenario: After the first screen
    Given an expired record
    When the list opens
    Then the list shows first
    And the clean-up runs once
    And the list then shows what is left

  @F-EXP-09 @SC-EXP-09a
  Scenario: At the end of the list
    Given a saved parking
    Then the line sits after the last row and is not a button

  @F-EXP-09 @SC-EXP-09b
  Scenario: Not when empty
    Given no parking
    Then the line is not shown

  @F-EXP-10 @SC-EXP-10a
  Scenario: The report
    Given records that expire and a building last visited 200 days ago
    Then the report names both numbers
    And a second run reports zero
