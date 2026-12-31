Feature: Fixes at the start of Part 3
  The camera-open mark and the photo folder name.

  @F-FIX-01 @SC-FIX-01a
  Scenario: Mark cleared on a throw
    Given the camera-open mark is set and the pending result throws
    When the pending result is recovered
    Then the list is empty and the mark is cleared

  @F-FIX-01 @SC-FIX-01b
  Scenario: No stale mark
    Given such a failure happened
    When a chosen photo is recovered later
    Then it is not marked as taken

  @F-FIX-02 @SC-FIX-02a
  Scenario: The adapter follows the constant
    Given PHOTO_FOLDER has another value
    Then the photo directory ends with that value

  @F-FIX-02 @SC-FIX-02b
  Scenario: The backup rules follow the constant
    Given PHOTO_FOLDER has another value
    Then the device-transfer rule includes that path

  @F-FIX-02 @SC-FIX-02c
  Scenario: One place
    Then the constant file has no import and one definition
    And the adapter and the plugin import it and hold no literal

  @F-FIX-02 @SC-FIX-02d
  Scenario: The plugin loads under plain Node
    When the plugin is required in a plain Node process
    Then it loads and its backup rule includes the photo folder
