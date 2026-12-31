Feature: Chips on the form
  A tap on a chip fills zone and level.

  @F-CHIP-01 @SC-CHIP-01a
  Scenario: Chips are the first card lines
    Given a building with five levels
    Then the chips are the first three lines of its card

  @F-CHIP-01 @SC-CHIP-01b
  Scenario: No history
    Given a building with no parking
    Then there are no chips

  @F-CHIP-01 @SC-CHIP-01c
  Scenario: On the form
    Given a building with history
    When it is chosen on the form
    Then three chips show, and none showed before

  @F-CHIP-01 @SC-CHIP-01d
  Scenario: From memory
    Given a building whose records all expired
    Then its chips come from the memory

  @F-CHIP-02 @SC-CHIP-02a
  Scenario: Tap fills zone and level
    Given a lot number already typed
    When the user taps a chip
    Then the zone and level are filled and the lot number is unchanged

  @F-CHIP-02 @SC-CHIP-02b
  Scenario: Never by itself
    Given a building with chips is chosen
    Then zone, level and lot stay empty

  @F-CHIP-02 @SC-CHIP-02c
  Scenario: Other building
    When another building is chosen
    Then the chips of that building show or none

  @F-CHIP-02 @SC-CHIP-02d
  Scenario: Label and target
    Then each chip has a label and is at least 48 dp high
