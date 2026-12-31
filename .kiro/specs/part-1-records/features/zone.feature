Feature: Zones inside buildings
  Large buildings can have zones of 1 to 30 characters.

  @F-ZONE-01 @SC-ZONE-01a
  Scenario: Add a zone
    Given the building "Mall One" is saved
    When the user adds the zone "  Green   Zone "
    Then the zone "Green Zone" is saved with a new id

  @F-ZONE-01 @SC-ZONE-01b
  Scenario: Older records keep no zone
    Given the building "Mall One" has a parking with no zone
    When the user adds the first zone "Green Zone"
    Then the older parking still has no zone

  @F-ZONE-01 @SC-ZONE-01c
  Scenario Outline: Zone name length
    Given the building "Mall One" is saved
    When the user adds a zone whose name has <length> characters
    Then the result is <result>

    Examples:
      | length | result       |
      | 0      | E_VALIDATION |
      | 30     | accepted     |
      | 31     | E_VALIDATION |

  @F-ZONE-02 @SC-ZONE-02a
  Scenario: Duplicate zone in one building
    Given "Mall One" has the zone "Green Zone"
    When the user adds " green   zone " to "Mall One"
    Then the result is E_DUPLICATE

  @F-ZONE-02 @SC-ZONE-02b
  Scenario: Same zone name in two buildings
    Given "Mall One" has the zone "Green Zone"
    When the user adds "Green Zone" to "Harbour Tower"
    Then both zones are saved

  @F-ZONE-02 @SC-ZONE-02c
  Scenario: The database refuses a duplicate zone name
    Given "Mall One" has the zone "Green Zone" stored
    When a zone "green zone" is inserted for the same building
    Then the database refuses the row

  @F-ZONE-03 @SC-ZONE-03a
  Scenario: A zone rename shows on past records
    Given a parking at "Mall One" in "Green Zone"
    When the user renames the zone to "Forest Zone"
    Then the parking list shows "Forest Zone"

  @F-ZONE-03 @SC-ZONE-03b
  Scenario: A duplicate zone rename is refused
    Given "Mall One" has the zones "Green Zone" and "Red Zone"
    When the user renames "Green Zone" to "red zone"
    Then the result is E_DUPLICATE and the name stays

  @F-ZONE-04 @SC-ZONE-04a
  Scenario: Delete an unused zone
    Given "Mall One" has the unused zone "Green Zone"
    When the user deletes the zone
    Then the building has no zones

  @F-ZONE-04 @SC-ZONE-04b
  Scenario: A used zone cannot be deleted
    Given a parking at "Mall One" in "Green Zone"
    When the user deletes the zone
    Then the result is E_IN_USE and the zone stays

  @F-ZONE-04 @SC-ZONE-04c
  Scenario: The screen explains a refused zone delete
    Given a parking at "Mall One" in "Green Zone"
    When the user presses "Delete Green Zone" on the form and confirms
    Then the text "This is used by a saved parking, so it cannot be deleted." is shown

  @F-ZONE-04 @SC-ZONE-04d
  Scenario: Deleting a zone asks first
    Given "Mall One" has the unused zone "Green Zone"
    When the user presses "Delete Green Zone"
    Then a dialog asks "Delete Green Zone?"
    And Cancel keeps the zone and Delete removes it

  @F-ZONE-05 @SC-ZONE-05a
  Scenario: A zone is required when the building has zones
    Given "Mall One" has the zone "Green Zone"
    When the user saves a parking at "Mall One" with no zone
    Then the result is E_VALIDATION for the zone

  @F-ZONE-05 @SC-ZONE-05b
  Scenario: No zone is needed when the building has none
    Given "Harbour Tower" has no zones
    When the user saves a parking at "Harbour Tower" with no zone
    Then the parking is saved with no zone

  @F-ZONE-05 @SC-ZONE-05c
  Scenario: A zone of another building is refused
    Given "Harbour Tower" has the zone "Blue Zone" and "Mall One" has "Green Zone"
    When the user saves a parking at "Mall One" with "Blue Zone"
    Then the result is E_VALIDATION for the zone

  @F-ZONE-05 @SC-ZONE-05d
  Scenario: The database refuses a zone of another building
    Given the zone "Blue Zone" belongs to "Harbour Tower"
    When a parking row for "Mall One" points to "Blue Zone"
    Then the database refuses the row

  @F-ZONE-06 @SC-ZONE-06a
  Scenario: Zone dropdown for a building with zones
    Given "Mall One" has the zone "Green Zone"
    When the user chooses "Mall One" on the form
    Then a Zone dropdown is shown and its last row is "Add zone"

  @F-ZONE-06 @SC-ZONE-06b
  Scenario: Small action for a building without zones
    Given "Harbour Tower" has no zones
    When the user chooses "Harbour Tower" on the form
    Then no Zone dropdown is shown and a small "Add zone" action is shown

  @F-ZONE-06 @SC-ZONE-06c
  Scenario: Rename and delete on each zone
    Given "Mall One" has the zone "Green Zone"
    When the user opens the Zone dropdown
    Then "Rename Green Zone" and "Delete Green Zone" are offered
