Feature: Back and unsaved changes
  The form asks before it throws away changes, on every supported Android version.

  @F-STORE-01 @SC-STORE-01a
  Scenario: The app hears the back button
    When the app config is read
    Then predictiveBackGestureEnabled is false

  @F-STORE-01 @SC-STORE-01b
  Scenario: Back with unsaved changes
    Given the form has an unsaved change
    When the user goes back
    Then "Discard changes?" is shown and the form stays until "Discard" is chosen

  @F-STORE-01 @SC-STORE-01c
  Scenario: Back with nothing to lose
    Given the form has no unsaved change
    When the user goes back
    Then the form closes with no question
    And an open sheet or the photo viewer closes first and the form stays
