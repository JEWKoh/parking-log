Feature: Parking records
  A parking record holds building, zone, level, lot number and date.

  @F-PARK-01 @SC-PARK-01a
  Scenario: Create a parking
    Given "Mall One" with the zone "Green Zone"
    When the user saves level "B2", lot "145" and today's date
    Then one parking is stored with a new id and a created time

  @F-PARK-01 @SC-PARK-01b
  Scenario: SQLite and the fake store parkings alike
    Given a parking is created in the SQLite repository and in the fake
    Then both read, update, list and delete it the same way

  @F-PARK-02 @SC-PARK-02a
  Scenario: Edit a parking
    Given a saved parking
    When the user changes the level and lot and saves
    Then the id stays and the new values are stored

  @F-PARK-02 @SC-PARK-02b
  Scenario: Edit a missing parking
    When the user saves changes to a parking that was removed
    Then the result is E_NOT_FOUND

  @F-PARK-03 @SC-PARK-03a
  Scenario: Delete a parking
    Given a saved parking
    When the user confirms Delete
    Then the parking is removed

  @F-PARK-03 @SC-PARK-03b
  Scenario: Cancel the delete
    Given a saved parking is open for editing
    When the user presses Delete and cancels the confirmation
    Then the parking stays

  @F-PARK-04 @SC-PARK-04a
  Scenario: Building is required
    When the user saves a parking with no building
    Then the result is E_VALIDATION for the building

  @F-PARK-04 @SC-PARK-04b
  Scenario: Unknown building
    When the user saves a parking for a building that does not exist
    Then the result is E_NOT_FOUND

  @F-PARK-04 @SC-PARK-04c
  Scenario: The database refuses an unknown building
    When a parking row points to a building id that is not stored
    Then the database refuses the row

  @F-PARK-05 @SC-PARK-05a
  Scenario: Lot numbers are text
    When the user saves the lot "  A-12 " and the lot "007"
    Then "A-12" and "007" are stored as typed

  @F-PARK-05 @SC-PARK-05b
  Scenario Outline: Lot number length
    When the user saves a lot number with <length> characters
    Then the result is <result>

    Examples:
      | length | result       |
      | 0      | E_VALIDATION |
      | 20     | accepted     |
      | 21     | E_VALIDATION |

  @F-PARK-05 @SC-PARK-05c
  Scenario: The database refuses a long lot number
    When a parking row has a lot number of 21 characters
    Then the database refuses the row

  @F-PARK-06 @SC-PARK-06a
  Scenario: A new building clears the rest
    Given the form holds "Mall One", zone, level "B2" and lot "145"
    When the user chooses "Harbour Tower"
    Then zone, level and lot number are empty

  @F-PARK-06 @SC-PARK-06b
  Scenario: The same building keeps the rest
    Given the form holds "Mall One", level "B2" and lot "145"
    When the user chooses "Mall One" again
    Then level and lot number stay

  @F-PARK-07 @SC-PARK-07a
  Scenario: Grouped by month
    Given parkings in May and June 2026
    When the list loads
    Then June comes first, and inside a day the newest added comes first

  @F-PARK-07 @SC-PARK-07b
  Scenario: A row reads like a sentence
    Given a parking at "Mall One", zone "Green Zone", level "B2", lot "145" on 2026-12-31
    When the list shows it
    Then the row reads "Mall One", "Green Zone, B2, Lot 145" and "Thu 31 Dec 2026"

  @F-PARK-07 @SC-PARK-07c
  Scenario: Tap a row to edit
    Given a saved parking in the list
    When the user taps its row
    Then the edit screen for that parking opens

  @F-PARK-08 @SC-PARK-08a
  Scenario: Double tap saves once
    Given a valid form
    When the user taps Save twice quickly
    Then exactly one parking is stored

  @F-PARK-09 @SC-PARK-09a
  Scenario: Leaving with changes asks
    Given the user typed a lot number
    When the user closes the form
    Then the app asks for confirmation before leaving

  @F-PARK-09 @SC-PARK-09b
  Scenario: Leaving without changes does not ask
    Given an untouched form
    When the user closes the form
    Then the app leaves without asking

  @F-PARK-10 @SC-PARK-10a
  Scenario: Shape checks come first
    Given a building with zones
    When the user saves with no zone and a lot number of 25 characters
    Then the first error names the lot number

  @F-PARK-11 @SC-PARK-11a
  Scenario: Every problem is reported
    When the user saves with no building, no level and no lot number
    Then the result is E_VALIDATION listing the building, the level and the lot number, with the building first

  @F-PARK-12 @SC-PARK-12a
  Scenario: A numbered level reads Level 3A
    Given a parking at "Mall One", level "3A", lot "12"
    When the list shows it
    Then the row and its spoken label read "Level 3A, Lot 12"

  @F-PARK-12 @SC-PARK-12b
  Scenario: Other levels keep their wording
    Given parkings with level "B2", "Open air" and "MEZZANINE"
    When the list shows them
    Then the rows read "B2, Lot 12", "Open air, Lot 12" and "MEZZANINE, Lot 12"
