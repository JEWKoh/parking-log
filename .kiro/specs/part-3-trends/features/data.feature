Feature: Delete all my data with scores
  Scores go with the rest.

  @F-DATA-04 @SC-DATA-04a
  Scenario: Memory and text
    Given a memory row with a level text
    When the user deletes all data
    Then no memory row is left and the text is gone from the files

  @F-DATA-04 @SC-DATA-04b
  Scenario: Scores and photos together
    Given photo rows, photo files and memory
    When the user deletes all data
    Then all of them are gone
