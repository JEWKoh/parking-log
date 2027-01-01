Feature: iOS configuration
  Encryption flag, privacy manifest, deployment target and permission texts.

  @F-STORE-07 @SC-STORE-07a
  Scenario: Encryption flag, tablets and target
    When the iOS config is read
    Then ITSAppUsesNonExemptEncryption is false, supportsTablet is false and the deployment target is 15.1 or higher

  @F-STORE-07 @SC-STORE-07b
  Scenario: Privacy manifest
    When the iOS config is read
    Then NSPrivacyTracking is false, no tracking domain is listed and each required-reason entry has a reason

  @F-STORE-07 @SC-STORE-07c
  Scenario: Permission texts
    When the iOS config is read
    Then the camera and photo-save texts are plain sentences and no read access to the library is asked for
