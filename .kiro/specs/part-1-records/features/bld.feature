Feature: Saved buildings
  A person saves the buildings where they park, with a name of 1 to 80 characters.

  @F-BLD-01 @SC-BLD-01a
  Scenario: Add a building with spaces around the name
    Given no building is saved
    When the user adds the building "  Mall   One "
    Then a building named "Mall One" is saved with a new id

  @F-BLD-01 @SC-BLD-01b
  Scenario Outline: Refuse a name of the wrong length
    Given no building is saved
    When the user adds a building whose name has <length> characters
    Then the result is <result>

    Examples:
      | length | result       |
      | 0      | E_VALIDATION |
      | 80     | accepted     |
      | 81     | E_VALIDATION |

  @F-BLD-01 @SC-BLD-01c
  Scenario: A new app holds nothing
    Given the app is opened for the first time
    Then no building and no zone is saved

  @F-BLD-01 @SC-BLD-01d
  Scenario: SQLite and the fake add and list buildings alike
    Given the SQLite repository and the in-memory fake are both empty
    When the buildings "Mall One" and "Harbour Tower" are added to each
    Then both list the same two buildings with the same fields

  @F-BLD-02 @SC-BLD-02a
  Scenario: A duplicate name is refused
    Given the building "Mall One" is saved
    When the user adds "mall one" or " MALL  ONE "
    Then the result is E_DUPLICATE and one building stays saved

  @F-BLD-02 @SC-BLD-02b
  Scenario: Another case of the own name is allowed on rename
    Given the building "Mall One" is saved
    When the user renames it to "MALL ONE"
    Then the building is named "MALL ONE"

  @F-BLD-02 @SC-BLD-02c
  Scenario: The database refuses names that differ by case
    Given the building "Mall One" is stored
    When a row named "MALL ONE" is inserted
    Then the database refuses the row

  @F-BLD-03 @SC-BLD-03a
  Scenario: A rename shows on past records
    Given the building "Mall One" has a saved parking
    When the user renames the building to "Mall Uno"
    Then the parking list shows "Mall Uno" for that parking

  @F-BLD-03 @SC-BLD-03b
  Scenario: A rename to a used name is refused
    Given the buildings "Mall One" and "Harbour Tower" are saved
    When the user renames "Mall One" to "harbour  tower"
    Then the result is E_DUPLICATE and the name stays "Mall One"

  @F-BLD-04 @SC-BLD-04a
  Scenario: Delete an unused building
    Given the building "Mall One" with the zone "Green Zone" and no parking
    When the user deletes the building
    Then the building and its zone are gone

  @F-BLD-04 @SC-BLD-04b
  Scenario: A used building cannot be deleted
    Given the building "Mall One" has a saved parking
    When the user deletes the building
    Then the result is E_IN_USE and the building stays

  @F-BLD-04 @SC-BLD-04c
  Scenario: The screen explains why a delete is refused
    Given the building "Mall One" has a saved parking
    When the user chooses Delete in the building's edit actions
    Then the text "This is used by a saved parking, so it cannot be deleted." is shown

  @F-BLD-05 @SC-BLD-05a
  Scenario: Dropdown order
    Given Home is "Alpha" and "Charlie" was used before "Bravo"
    And "Delta" and "Echo" were never used, "Echo" added last
    When the building list opens
    Then the order is Alpha, Bravo, Charlie, Echo, Delta

  @F-BLD-05 @SC-BLD-05b
  Scenario: Filter ignores case and extra spaces
    Given the buildings "Mall One", "Harbour Tower" and "Mall Two" are saved
    When the user types "  mall   one "
    Then only "Mall One" is listed

  @F-BLD-05 @SC-BLD-05c
  Scenario: Add offer only for a new name
    Given the building "Mall One" is saved
    When the user types "Mall"
    Then the list offers "Add Mall"
    When the user types "mall  one"
    Then no add offer is shown

  @F-BLD-05 @SC-BLD-05d
  Scenario: Tapping the add offer saves and selects the building
    Given the building list is open and the user typed "Mall Two"
    When the user taps "Add Mall Two"
    Then the building "Mall Two" is saved and selected on the form

  @F-BLD-06 @SC-BLD-06a
  Scenario: Loading shows placeholders, not the empty text
    Given the building list has not answered yet
    When the building sheet opens
    Then plain placeholder rows are shown
    And "Type a name to add your first building." and "Set home" are not shown

  @F-BLD-06 @SC-BLD-06b
  Scenario: Error and try again
    Given the building list cannot be read
    When the building sheet opens
    Then "Could not load your buildings." and a "Try again" button are shown
    And a tap on "Try again" reads the list again and shows the buildings
