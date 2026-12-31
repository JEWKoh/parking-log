Feature: Levels
  The level dropdown helps the person pick a level quickly.

  @F-LEVEL-01 @SC-LEVEL-01a
  Scenario: Recent levels first
    Given levels "3", "B2" and "3" were used at "Mall One" in that order
    When the level options are built
    Then "B2" is first, then "3", with no repeats and at most 5 recent levels

  @F-LEVEL-01 @SC-LEVEL-01b
  Scenario: Fixed order after recent levels
    Given no level was used before
    When the level options are built
    Then the order is Open air, B1, B2, B2M, B3, B4, B5, 1 to 21, Other

  @F-LEVEL-01 @SC-LEVEL-01c
  Scenario: The dropdown shows that order
    Given "B2" and "2" were used at "Mall One"
    When the user opens the Level dropdown
    Then the options are listed in that order

  @F-LEVEL-02 @SC-LEVEL-02a
  Scenario: Open air
    Given the user picks "Open air"
    When the parking is saved
    Then the stored level is OPEN_AIR and it is shown as "Open air"

  @F-LEVEL-03 @SC-LEVEL-03a
  Scenario: Split levels
    When parkings are saved for levels "3", "3A" and "3B"
    Then three different level values are stored

  @F-LEVEL-03 @SC-LEVEL-03b
  Scenario: A or B only for levels 1 to 21
    When the user picks level "3"
    Then none, A and B are offered
    When the user picks "B2", "Open air" or "Other"
    Then no A or B choice is offered

  @F-LEVEL-04 @SC-LEVEL-04a
  Scenario Outline: Other level length
    When the user saves a parking with the Other level of <length> characters
    Then the result is <result>

    Examples:
      | length | result       |
      | 20     | accepted     |
      | 21     | E_VALIDATION |

  @F-LEVEL-04 @SC-LEVEL-04b
  Scenario: Other asks for the sign text
    When the user picks "Other"
    Then a field "Level on the sign" is shown

  @F-LEVEL-05 @SC-LEVEL-05a
  Scenario: Level is required
    When the user saves a parking with no level
    Then the result is E_VALIDATION for the level
