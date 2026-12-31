Feature: Home building
  One saved building can be marked as Home.

  @F-HOME-01 @SC-HOME-01a
  Scenario: A new Home replaces the old one
    Given "Mall One" is Home and "Harbour Tower" is saved
    When the user sets "Harbour Tower" as Home
    Then only "Harbour Tower" is Home and both buildings stay saved

  @F-HOME-01 @SC-HOME-01b
  Scenario: The database refuses two Homes
    Given "Mall One" is stored as Home
    When a second building is inserted as Home
    Then the database refuses the row

  @F-HOME-01 @SC-HOME-01c
  Scenario: A failed Home change keeps the old Home
    Given "Mall One" is Home
    When the user sets a building that does not exist as Home
    Then the result is E_NOT_FOUND and "Mall One" is still Home

  @F-HOME-02 @SC-HOME-02a
  Scenario: Remove Home
    Given "Mall One" is Home
    When the user removes Home from "Mall One"
    Then "Mall One" stays saved and no building is Home

  @F-HOME-03 @SC-HOME-03a
  Scenario: Home row at the top
    Given "Mall One" is Home and "Harbour Tower" is saved
    When the building list opens
    Then "Mall One" is the first row with a home icon

  @F-HOME-03 @SC-HOME-03b
  Scenario: Set home row
    Given "Harbour Tower" is saved and no building is Home
    When the building list opens
    Then the first row reads "Set home"

  @F-HOME-03 @SC-HOME-03c
  Scenario: Choosing Home fills only the building
    Given "Mall One" is Home and has the zone "Green Zone"
    When the user taps the Home row
    Then "Mall One" is selected and zone, level and lot number are empty

  @F-HOME-01 @SC-HOME-01d
  Scenario: Adding a building as Home is all or nothing
    Given "Mall One" is Home
    When the user adds "Harbour Tower" as Home and the second change fails
    Then "Harbour Tower" is not saved and "Mall One" is still Home
