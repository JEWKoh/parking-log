Feature: Strength and trend
  One pure function scores the levels of a building.

  @F-SCORE-01 @SC-SCORE-01a
  Scenario: The constants
    Then the named constants have the values of the spec

  @F-SCORE-01 @SC-SCORE-01b
  Scenario: Decay and add
    Given a first visit to B2 and then one to B1
    Then B2 is 0.8 and B1 is 1

  @F-SCORE-01 @SC-SCORE-01c
  Scenario: The cap
    Given a stored score above 5
    When a visit is applied
    Then the score is 5

  @F-SCORE-01 @SC-SCORE-01d
  Scenario: Forgetting
    Given a level used once and then four visits elsewhere
    Then it is kept at 0.512 after three and gone after four

  @F-SCORE-01 @SC-SCORE-01e
  Scenario: Pure
    Given a frozen list of scores
    When a visit is applied
    Then the input is unchanged and a new list comes back

  @F-SCORE-02 @SC-SCORE-02a
  Scenario: Rounded up
    Given the scores 0.5, 1, 1.8, 2.44, 3.5, 4, 4.2 and 5
    Then the dots are 1, 1, 2, 3, 4, 4, 5 and 5

  @F-SCORE-03 @SC-SCORE-03a
  Scenario: Score then recency
    Given scores 2, 2 and 3 with different last dates
    Then the highest comes first and the tie goes to the later date

  @F-SCORE-03 @SC-SCORE-03b
  Scenario: Same day
    Given two visits on one day
    Then the one added later is the more recent

  @F-SCORE-04 @SC-SCORE-04a
  Scenario: The two windows
    Given today is 30 June
    Then 3 June is in the last 28 days
    And 2 June and 6 May are in the 28 days before
    And 5 May is in neither

  @F-SCORE-04 @SC-SCORE-04b
  Scenario: Up, down and same
    Given more, fewer and equal visits
    Then the trend is up, down and same

  @F-SCORE-04 @SC-SCORE-04c
  Scenario: No trend
    Given a level with a memory and no visits
    Then it shows dots and no trend

  @F-SCORE-05 @SC-SCORE-05a
  Scenario: One level
    Given five visits to B2
    Then the score is 3.36, 4 dots, trend up

  @F-SCORE-05 @SC-SCORE-05b
  Scenario: Two alternating levels
    Given A and B alternating three times each
    Then B leads with 3 dots and A has 2

  @F-SCORE-05 @SC-SCORE-05c
  Scenario: Four or more levels
    Given five different levels one after another
    Then the top three are the last three used
    And the first is forgotten

  @F-SCORE-05 @SC-SCORE-05d
  Scenario: A change of habit
    Given ten visits to A and then six to B
    Then B leads with 4 dots and trend up
    And A has 2 dots and trend down

  @F-SCORE-05 @SC-SCORE-05e
  Scenario: A forgotten level
    Given a level used once and passed over four times
    Then it is not listed

  @F-SCORE-05 @SC-SCORE-05f
  Scenario: Same level in two zones
    Given B2 in two zones and with no zone
    Then there are three lines

  @F-SCORE-05 @SC-SCORE-05g
  Scenario: 3A and 3B differ
    Given visits to 3A and 3B
    Then there are two lines

  @F-SCORE-05 @SC-SCORE-05h
  Scenario: Memory plus records
    Given a stored score and one new visit
    Then the score is decayed and increased
    And the stored memory is not changed
