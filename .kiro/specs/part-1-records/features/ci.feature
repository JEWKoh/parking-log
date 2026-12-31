Feature: Continuous integration checks
  Repository scripts guard the rules that tests alone cannot.

  @NF-CI-01 @SC-CI-01a
  Scenario: Workflow safety
    When the workflow files are read
    Then each declares read-only permissions and pins every action to a full commit SHA

  @NF-CI-02 @SC-CI-02a
  Scenario: Traceability script
    When the script runs on this repository
    Then it passes
    When a requirement has no test
    Then the script fails and names the requirement

  @NF-CI-03 @SC-CI-03a
  Scenario: APK permission check
    When the script reads a manifest with a blocked permission
    Then it fails
    When the script reads a clean manifest
    Then it passes
    And INTERNET fails only for a release build

  @NF-CI-04 @SC-CI-04a
  Scenario: Dependabot
    When .github/dependabot.yml is read
    Then it lists the npm and github-actions ecosystems
