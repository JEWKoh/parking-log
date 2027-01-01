@part6 @area-dev
Feature: What the built app withstands

  @NF-DEV-01 @SC-DEV-01a
  Scenario: Restart
    Given a saved parking
    When the app is stopped and started again
    Then the parking is still in the list

  @NF-DEV-02 @SC-DEV-02a
  Scenario: Camera refused
    Given the camera permission is refused
    When the user taps Take photo
    Then a message says that the camera is off and Choose photo works

  @NF-DEV-03 @SC-DEV-03a
  Scenario: Hostile text
    Given an empty app
    When code is typed as a building name and saved
    Then the list shows the code as text

  @NF-DEV-04 @SC-DEV-04a
  Scenario: Small screen
    Given 320 dp, font scale 2 and the three-button bar
    When the user adds a parking and opens every list
    Then every field and every last row can be reached

  @NF-DEV-05 @SC-DEV-05a
  Scenario: Landscape
    Given a phone turned on its side
    When the user adds a parking and opens Trends
    Then the parking is saved and Trends can be read

  @NF-DEV-06 @SC-DEV-06a
  Scenario: Old data
    Given a database of the first version with records from 70 days ago
    When the app starts
    Then the newest parking is shown, the old ones are gone and their level is offered

  @NF-DEV-07 @SC-DEV-07a
  Scenario: Many records
    Given 600 parkings and 300 photos
    When the app starts and the list is scrolled
    Then the rows and the counts are right and the start time is reported

  @NF-DEV-08 @SC-DEV-08a
  Scenario: Backup and restore
    Given a saved parking and a backup
    When the app is removed and installed again
    Then the parking is in the list
