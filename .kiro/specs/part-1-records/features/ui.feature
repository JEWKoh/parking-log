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

  @NF-UI-04 @SC-UI-04b
  Scenario: No literal font size in a component
    When the source files are scanned
    Then no font size number is written outside src/shared/theme

  @NF-UI-05 @SC-UI-05a
  Scenario: Two-tab shell
    When the tab layout is rendered
    Then the Parking and Trends tabs are declared, in that order, and one Trends route exists

  @NF-UI-06 @SC-UI-06a
  Scenario: Large text
    Given the system font scale is 2
    When the form is shown
    Then the lot number field is stacked under the level dropdown

  @F-UI-07 @SC-UI-07a
  Scenario: All messages at once
    Given nothing is chosen on a new form
    When the user presses Save
    Then the messages for the building, the level and the lot number are shown at once, each beside its field

  @F-UI-07 @SC-UI-07b
  Scenario: Only the first message is announced
    Given the form shows several messages
    Then the first message is announced to screen readers and the others are not

  @F-UI-08 @SC-UI-08a
  Scenario: Home title
    When the home screen opens
    Then its header reads "Parking"

  @F-UI-10 @SC-UI-10a
  Scenario: Header in dark mode
    Given the system is in dark mode
    When the home screen opens
    Then the header uses the dark surface, divider and text colours

  @F-UI-10 @SC-UI-10b
  Scenario: Header in light mode
    Given the system is in light mode
    When the home screen opens
    Then the header uses the light surface, divider and text colours

  @F-UI-09 @SC-UI-09a
  Scenario: Empty state is centred
    Given no parking is saved
    When the home screen opens
    Then the sentence is centred in the space above the "Add parking" button

  @F-UI-14 @SC-UI-14a
  Scenario: A sheet ends above the bottom inset
    Given the bottom safe-area inset is 48
    When a sheet opens
    Then the bottom padding of its scrolling content is the normal padding plus 48

  @F-UI-14 @SC-UI-14b
  Scenario: The photo viewer stays inside the insets
    Given the safe-area insets are 48 on every side
    When the photo viewer opens
    Then its header and its picture are padded by those insets, the bottom one included

  @F-UI-14 @SC-UI-14c
  Scenario: No inset known
    Given there is no safe-area provider or the inset is 0
    When a sheet opens
    Then the bottom padding is the normal padding
