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

  @F-LEVEL-06 @SC-LEVEL-06a
  Scenario: Group headings
    Given "B2" was used at "Mall One"
    When the user opens the Level dropdown
    Then the headings "Used here", "Open air", "Basement", "Levels" and "Other" are shown above their groups

  @F-LEVEL-06 @SC-LEVEL-06b
  Scenario: No used levels, no Used here heading
    Given no level was used before at "Mall One"
    When the user opens the Level dropdown
    Then the heading "Used here" is not shown

  @F-LEVEL-07 @SC-LEVEL-07a
  Scenario Outline: Levels are saved in capitals
    When the user saves a parking with the level "<typed>"
    Then the saved level is "<saved>"

    Examples:
      | typed         | saved         |
      | 3a            | 3A            |
      |  3A           | 3A            |
      | mezzanine  2  | MEZZANINE 2   |

  @F-LEVEL-07 @SC-LEVEL-07b
  Scenario: The length limit applies after the change
    When the user saves a parking with a level of 20 characters that has a double space
    Then the result is accepted

  @F-LEVEL-08 @SC-LEVEL-08a
  Scenario: A and B choice on one line
    Given the screen is 390 dp wide and the text size is normal
    When the user picks level "3"
    Then none, A and B are shown on one line
