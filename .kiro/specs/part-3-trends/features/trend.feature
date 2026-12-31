Feature: Trends tab
  The Trends tab with ranges, bars, buildings and usual levels.

  @F-TREND-01 @SC-TREND-01a
  Scenario: Two tabs
    Given the app is open
    Then the tab bar shows "Parking" and "Trends"
    And each tab has a header with its name

  @F-TREND-01 @SC-TREND-01b
  Scenario: A thin route
    Given the Trends route file
    Then it only renders the Trends screen

  @F-TREND-02 @SC-TREND-02a
  Scenario: The ranges come from one list
    Given the list RANGE_DAYS
    Then it holds 28 and 56
    And the ranges give 4 and 8 bars

  @F-TREND-02 @SC-TREND-02b
  Scenario: The 4-week edge
    Given today is 30 June
    And parkings on 2 June, 3 June, 30 June and 1 July
    When the 4-week range is built
    Then 3 June and 30 June are counted and 2 June and 1 July are not

  @F-TREND-02 @SC-TREND-02c
  Scenario: The 8-week edge
    Given today is 30 June
    And parkings on 5 May, 6 May and 3 June
    When the 8-week range is built
    Then 6 May and 3 June are counted and 5 May is not

  @F-TREND-03 @SC-TREND-03a
  Scenario: Total and different buildings
    Given four parkings at two buildings in the range
    Then the figures are 4 and 2
    And an empty range gives 0 and 0

  @F-TREND-03 @SC-TREND-03b
  Scenario: A renamed building counts once
    Given two parkings at a building that was renamed afterwards
    When the 4-week overview is read
    Then one building is counted
    And it shows the new name

  @F-TREND-04 @SC-TREND-04a
  Scenario: Blocks end today
    Given today is 30 June
    When the 4-week chart is built
    Then the blocks run from 3 June to 30 June in four 7-day steps
    And the 8-week chart has eight blocks

  @F-TREND-04 @SC-TREND-04b
  Scenario: Empty weeks show 0
    Given one parking in the last week of 8
    Then the other seven bars show 0

  @F-TREND-04 @SC-TREND-04c
  Scenario: A year end inside the range
    Given today is 10 January
    And parkings on 31 December and 1 January
    Then both fall in the block of 28 December to 3 January

  @F-TREND-04 @SC-TREND-04d
  Scenario: Short date under a bar
    Given the date 2026-05-18
    Then the label reads "18 May"

  @F-TREND-05 @SC-TREND-05a
  Scenario: At most five
    Given seven buildings with 7 down to 1 parkings
    Then the list shows the five busiest in order

  @F-TREND-05 @SC-TREND-05b
  Scenario: Ties are alphabetical
    Given three buildings with one parking each
    Then they are listed in alphabetical order

  @F-TREND-05 @SC-TREND-05c
  Scenario: Counted by id
    Given two parkings at the Home building
    Then one row holds count 2 and the Home mark

  @F-TREND-06 @SC-TREND-06a
  Scenario: Overview from the clock
    Given parkings 27, 28, 55 and 56 days ago
    Then 4 weeks counts one and 8 weeks counts three
    And moving the clock one day moves the edges

  @F-TREND-06 @SC-TREND-06b
  Scenario: Card order
    Given Home and three other buildings, one with only a memory
    Then Home is first, then the others by most recent use

  @F-TREND-06 @SC-TREND-06c
  Scenario: Cards only for used buildings, three lines at most
    Given a building never used and one with five levels
    Then only the used building has a card with three lines

  @F-TREND-06 @SC-TREND-06d
  Scenario: The range does not change the cards
    Given a card is read
    When the overview is read for 4 and 8 weeks
    Then the cards are the same

  @F-TREND-07 @SC-TREND-07a
  Scenario: Visits oldest first with current names
    Given parkings saved in any order and a renamed building
    When the visits are listed
    Then they come oldest first with the new name and no lot number

  @F-TREND-07 @SC-TREND-07b
  Scenario: Memory with names
    Given a record that expired
    When the memory is listed
    Then the row holds building, zone, level, score and last date

  @F-TREND-08 @SC-TREND-08a
  Scenario: Default 4 weeks and the figures
    Given parkings in the last 8 weeks
    When the Trends tab opens
    Then "4 weeks" is selected and the two figures show the 4-week numbers

  @F-TREND-08 @SC-TREND-08b
  Scenario: Switch to 8 weeks
    When the user taps "8 weeks"
    Then eight bars and the 8-week figures show
    And tapping "4 weeks" brings the four bars back

  @F-TREND-08 @SC-TREND-08c
  Scenario: Bars with counts, dates and labels
    Then each bar shows its count and start date
    And has a spoken label with the full date and the count

  @F-TREND-08 @SC-TREND-08d
  Scenario: Most used buildings
    Then the busiest building is first with its count
    And the Home building says so in its label

  @F-TREND-08 @SC-TREND-08e
  Scenario: Cards with lines
    Then each card lists its levels with dots, trend arrow and word
    And the spoken label is complete
    And no lot number shows

  @F-TREND-08 @SC-TREND-08f
  Scenario: Cards ignore the switch
    When the user switches range
    Then the cards stay the same

  @F-TREND-08 @SC-TREND-08g
  Scenario: Empty range
    Given no parking in the last 4 weeks
    Then one sentence shows instead of figures and chart
    And the cards still show

  @F-TREND-08 @SC-TREND-08h
  Scenario: Loading
    While the data loads
    Then "Loading trends" shows with the switch

  @F-TREND-08 @SC-TREND-08i
  Scenario: Error and try again
    Given the data cannot be read
    Then a plain message and "Try again" show
    And a tap on it loads the data again

  @NF-UI-11 @SC-UI-11a
  Scenario: Labels and targets
    Given the Trends tab with data
    Then every radio and line has a label and is at least 48 dp high

  @NF-UI-11 @SC-UI-11b
  Scenario: Hard data
    Given an 80-character building name and font scale 2 on 320 dp
    Then the name wraps and the screen still shows all sections

  @NF-UI-11 @SC-UI-11c
  Scenario: Light and dark
    Given light or dark mode
    Then the bars and dots take their colours from the theme

  @NF-UI-12 @SC-UI-12a
  Scenario: Flat foot
    Given the Trends tab with data
    Then each bar has rounded top corners and square bottom corners

  @NF-UI-12 @SC-UI-12b
  Scenario: Tabular digits
    Given the Trends tab with data
    Then the figures, the bar counts and the building counts use tabular digits

  @NF-UI-13 @SC-UI-13a
  Scenario: Eight bars fit
    Given the 8 week range on a 320 dp screen at normal text size
    Then all 8 bars fit, each with its count, day and month

  @NF-UI-13 @SC-UI-13b
  Scenario: A chart wider than the screen
    Given large text makes the chart wider than the screen
    Then the chart opens at the newest week

  @NF-UI-13 @SC-UI-13c
  Scenario: Tab names
    Given the tab bar
    Then the names use the label size and no empty icon space is kept

  @NF-UI-13 @SC-UI-13d
  Scenario: A week with no parking
    Given a week with no parking
    Then its bar is muted and the others use the accent colour
