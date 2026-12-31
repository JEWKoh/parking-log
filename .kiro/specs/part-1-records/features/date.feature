Feature: Dates
  The date is the phone's local calendar date.

  @F-DATE-01 @SC-DATE-01a
  Scenario: Default date
    Given today is 2026-06-15 on the phone
    When the form opens
    Then the date is 2026-06-15

  @F-DATE-01 @SC-DATE-01b
  Scenario: Local day, not the UTC day
    Given the phone is in UTC+8 and the local time is 00:30 on 2026-03-15
    When the form opens
    Then the date is 2026-03-15 although the UTC day is 2026-03-14

  @F-DATE-02 @SC-DATE-02a
  Scenario: No future date
    Given today is 2026-06-15
    When the user saves 2026-06-16
    Then the result is E_VALIDATION for the date
    When the user saves 2026-06-15
    Then the parking is saved

  @F-DATE-03 @SC-DATE-03a
  Scenario: Sixty days back
    Given today is 2026-06-15
    When the user saves the date 60 days ago
    Then the parking is saved
    When the user saves the date 61 days ago
    Then the result is E_VALIDATION for the date

  @F-DATE-03 @SC-DATE-03b
  Scenario: An unchanged old date stays valid on edit
    Given a parking dated 60 days ago and 35 days have passed
    When the user changes only the lot number and saves
    Then the parking is saved with the old date

  @F-DATE-04 @SC-DATE-04a
  Scenario: Previous and next day
    Given today is Mon 15 Jun 2026
    When the user taps "Previous day"
    Then the date reads "Sun 14 Jun 2026"
    When the user taps "Next day"
    Then the date reads "Mon 15 Jun 2026"

  @F-DATE-04 @SC-DATE-04b
  Scenario: Next day is disabled on today
    Given the date is today
    Then the "Next day" button is disabled

  @F-DATE-04 @SC-DATE-04c
  Scenario: Across the year end
    When one day is added to 2026-12-31
    Then the date is 2027-01-01
    When one day is removed from 2027-01-01
    Then the date is 2026-12-31
