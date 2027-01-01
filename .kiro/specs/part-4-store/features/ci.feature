Feature: Store workflows
  store-check on pull requests and store-release by hand.

  @F-STORE-08 @SC-STORE-08a
  Scenario: store-check is safe
    When store-check.yml is read
    Then it runs on pull requests, has read-only permissions, names no secret and pins every action to a SHA

  @F-STORE-08 @SC-STORE-08b
  Scenario: store-check builds both Android packages
    When store-check.yml is read
    Then it builds the aab and the apk named parking-log-store-check and runs the package check on both

  @F-STORE-08 @SC-STORE-08c
  Scenario: store-check builds iOS
    When store-check.yml is read
    Then the iOS job runs on macOS, fails below Xcode 26 and builds the simulator app and an unsigned archive

  @F-STORE-09 @SC-STORE-09a
  Scenario: store-release starts by hand in the environment
    When store-release.yml is read
    Then it runs only on workflow_dispatch in the environment store

  @F-STORE-09 @SC-STORE-09b
  Scenario: A missing secret stops the run
    Given one secret is missing
    When store-release starts
    Then the first step stops and names it, and no step prints a secret

  @F-STORE-09 @SC-STORE-09c
  Scenario: Release outputs
    When store-release.yml is read
    Then it signs aab, apk and ipa, uploads three artifacts, publishes the apk and an SBOM to a draft release tagged with the version, marked as sideload only, and never submits to a store

  @F-STORE-09 @SC-STORE-09e
  Scenario: An existing release stops the run early
    Given the release v<version> exists
    When store-release starts
    Then check-secrets stops before any build

  @F-STORE-09 @SC-STORE-09f
  Scenario: A re-run gets a new build number
    When store-release.yml is read
    Then the build number is the run number times 100 plus the run attempt

  @F-STORE-09 @SC-STORE-09g
  Scenario: Android can be released without an Apple account
    Given only the four Android secrets are set
    When store-release starts for android
    Then the secret check passes and the iOS job is skipped

  @F-STORE-09 @SC-STORE-09h
  Scenario: The profile is for the app target only
    When the iOS projects are prepared for signing
    Then the app target has the profile and the Pods targets are not signed on their own

  @F-STORE-09 @SC-STORE-09d
  Scenario: Keys are removed
    When store-release.yml is read
    Then an always() step deletes the key files and the repository holds no key file

  @NF-STORE-16 @SC-STORE-16a
  Scenario: Nothing new in the app
    When package.json and the app config are compared with Part 3
    Then no runtime dependency, permission or network call is added

  @NF-STORE-16 @SC-STORE-16b
  Scenario: Secrets only in store-release
    When every workflow is read
    Then only store-release.yml names a secret and no other workflow writes contents

  @NF-STORE-17 @SC-STORE-17a
  Scenario: ci.yml is unchanged
    When ci.yml is read
    Then its job names are check, test, traceability, build, audit, secret-scan, mobsfscan, codeql and dependency-review
