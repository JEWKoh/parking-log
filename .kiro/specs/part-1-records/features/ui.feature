Feature: Screens
  Calm, accessible screens that work with large text.

  @F-UI-01 @SC-UI-01a
  Scenario: Empty state
    Given no parking is saved
    When the home screen opens
    Then one short sentence and the "Add parking" button are shown

  @F-UI-02 @SC-UI-02a
  Scenario: Message beside the field
    Given a building and a level are chosen and the lot number is empty
    When the user presses Save
    Then "Enter the lot number" appears inside the lot number field area

  @F-UI-02 @SC-UI-02b
  Scenario: Messages are announced
    When a validation message is shown
    Then it has the alert role for screen readers

  @NF-UI-03 @SC-UI-03a
  Scenario: Touch targets and labels
    When the list and the form are shown
    Then every button has an accessible name and is at least 48 dp high and wide

  @NF-UI-04 @SC-UI-04a
  Scenario: Theme in one file
    When the source files are scanned
    Then no raw colour value exists outside src/shared/theme

  @NF-UI-05 @SC-UI-05a
  Scenario: No Trends tab
    When the tab layout is rendered
    Then only the Parking tab is declared and no Trends route exists

  @NF-UI-06 @SC-UI-06a
  Scenario: Large text
    Given the system font scale is 2
    When the form is shown
    Then the lot number field is stacked under the level dropdown
