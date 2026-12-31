Feature: Delete all my data
  The person can erase everything the app holds.

  @F-DATA-01 @SC-DATA-01a
  Scenario: Delete everything
    Given buildings, zones, parkings and a Home mark are saved
    When the user confirms "Delete all my data"
    Then no row remains in any table

  @F-DATA-01 @SC-DATA-01b
  Scenario: A failure keeps the data
    Given buildings, zones and parkings are saved
    When the deletion fails half way
    Then everything is rolled back and all rows are still there

  @F-DATA-01 @SC-DATA-01c
  Scenario: The confirmation mentions the phone's backup
    When the user presses "Delete all my data"
    Then the confirmation says an older copy in the phone's backup is replaced by the next backup
    When the user cancels
    Then nothing is deleted

  @F-DATA-01 @SC-DATA-01d
  Scenario: Placement
    When the building list is open
    Then "Delete all my data" is the last item

  @F-DATA-01 @SC-DATA-01e
  Scenario: The log cannot be truncated
    Given a read is still open on the database
    When the user confirms "Delete all my data"
    Then the rows are gone and the result says the clean-up must be repeated

  @F-DATA-01 @SC-DATA-01f
  Scenario: A busy checkpoint is tried again
    Given a read is open for a short time
    When the user confirms "Delete all my data"
    Then the checkpoint is tried again and the deletion succeeds

  @F-DATA-02 @SC-DATA-02a
  Scenario: The damaged copy is removed
    Given a damaged copy with its -wal and -shm files
    When the user confirms "Delete all my data"
    Then the copy and both files are removed

  @F-DATA-02 @SC-DATA-02b
  Scenario: The damaged copy cannot be removed
    Given a damaged copy that cannot be removed
    When the user confirms "Delete all my data"
    Then the result says the data was deleted but the copy was not removed

  @F-DATA-02 @SC-DATA-02c
  Scenario: No damaged copy exists
    Given no damaged copy
    When the user confirms "Delete all my data"
    Then the deletion succeeds
