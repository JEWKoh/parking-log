Feature: Store listing
  Text limits, answers, icons, screenshots, checklist and runbook.

  @F-STORE-10 @SC-STORE-10a
  Scenario: Listing limits
    When store/listing.md is read
    Then every Play and App Store field is within its limit

  @F-STORE-10 @SC-STORE-10b
  Scenario: Listing content
    When store/listing.md is read
    Then it has a category, release notes and age rating answers and no claim of certification or audit

  @F-STORE-11 @SC-STORE-11a
  Scenario: Answers match the app
    When the data safety and App Privacy files are read
    Then they say that no data is collected or shared, name the phone backup and list exactly the permissions of the config

  @F-STORE-11 @SC-STORE-11b
  Scenario: Every dependency is named
    When store/data-safety.md is read
    Then each dependency of package.json appears in its table with the note "None known", and the backup note matches SECURITY section 3

  @F-STORE-14 @SC-STORE-14a
  Scenario: Store icons
    When the icon script has run
    Then the Play icon is 512 by 512 and the App Store icon is 1024 by 1024 with no transparent pixel

  @F-STORE-14 @SC-STORE-14c
  Scenario: Feature graphic
    When the icon script has run
    Then the Play feature graphic is 1024 by 500 with no alpha

  @F-STORE-14 @SC-STORE-14b
  Scenario: Screenshots are real and sized
    When store/screenshots is read
    Then each PNG is a phone size without alpha and the README lists what is missing

  @F-STORE-15 @SC-STORE-15a
  Scenario: Checklist names the secrets
    When STORE-CHECKLIST.md is read
    Then it names every secret that store-release.yml reads, the environment and the Pages setting

  @F-STORE-15 @SC-STORE-15b
  Scenario: Runbook is honest
    When docs/release-tests.md is read
    Then each of the nine checks has a status and a check marked not run has no number
