Feature: Delete all my data with photos
  Photo rows and files go with the rest.

  @F-DATA-03 @SC-DATA-03a
  Scenario: Rows and files are removed
    Given a parking with two photos
    When the user deletes all data
    Then no photo row and no photo file is left
    And no file name or building name is readable in the database files

  @F-DATA-03 @SC-DATA-03b
  Scenario: A stuck photo file is reported
    Given a photo file cannot be removed
    When the user deletes all data
    Then the failure is reported and the rows are gone
