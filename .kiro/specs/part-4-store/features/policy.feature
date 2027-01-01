Feature: Privacy policy
  The page, its publishing and the link in the app.

  @F-STORE-12 @SC-STORE-12a
  Scenario: The page says what it must
    When docs/privacy/index.html is read
    Then it holds each statement of F-STORE-12 R1 and the GitHub issues link, and it does not claim that the phone has no network access

  @F-STORE-12 @SC-STORE-12b
  Scenario: Publishing is minimal
    When pages.yml is read
    Then it pins its actions and has only the permissions contents read, pages write and id-token write

  @F-STORE-13 @SC-STORE-13a
  Scenario: The line opens the policy
    Given the building list is open
    When the user taps "Privacy policy"
    Then the phone's browser is asked to open the policy address

  @F-STORE-13 @SC-STORE-13b
  Scenario: One https address and no network permission
    Then the address is one https constant and INTERNET stays blocked
