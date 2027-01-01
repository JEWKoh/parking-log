@part6 @area-jny
Feature: User journeys on an emulator
  The journeys of UIUX.md section 10, on the built app.

  @F-JNY-01 @SC-JNY-01a
  Scenario: My first parking
    Given an empty app on an emulator
    When the steps of journey 10.1 are done
    Then it saves, corrects and deletes a parking, sets Home and deletes everything

  @F-JNY-02 @SC-JNY-02a
  Scenario: A usual level
    Given an empty app on an emulator
    When the steps of journey 10.2 are done
    Then one tap fills the level, and Save asks for the lot number

  @F-JNY-03 @SC-JNY-03a
  Scenario: Zones
    Given an empty app on an emulator
    When the steps of journey 10.3 are done
    Then the zone is saved, a used zone stays, an unused one goes, and the new name shows

  @F-JNY-04 @SC-JNY-04a
  Scenario: Yesterday
    Given an empty app on an emulator
    When the steps of journey 10.4 are done
    Then the list shows yesterday's date

  @F-JNY-05 @SC-JNY-05a
  Scenario: Discard
    Given an empty app on an emulator
    When the steps of journey 10.5 are done
    Then the app asks, and keeps or discards as chosen

  @F-JNY-06 @SC-JNY-06a
  Scenario: Missing details
    Given an empty app on an emulator
    When the steps of journey 10.6 are done
    Then three messages are shown, and the corrected form is saved

  @F-JNY-07 @SC-JNY-07a
  Scenario: Buildings
    Given an empty app on an emulator
    When the steps of journey 10.7 are done
    Then the new name shows, the used building stays and the unused one goes

  @F-JNY-08 @SC-JNY-08a
  Scenario: A photo
    Given an empty app on an emulator
    When the steps of journey 10.8 are done
    Then the photo opens full screen and is gone after Remove and Save
