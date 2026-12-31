@part1 @area-icon
Feature: App icon
  The app icon and splash show a car on a tissue pack, with no text.

  @F-ICON-01 @SC-ICON-01a
  Scenario: The six images have the icon size
    When the files in assets are read
    Then icon.png, icon-dark.png, icon-tinted.png, adaptive-icon-foreground.png, adaptive-icon-monochrome.png and splash-icon.png are each 1024 by 1024 px

  @F-ICON-01 @SC-ICON-01b
  Scenario: The iPhone icons are opaque
    When the three iPhone icons are read
    Then no pixel has an alpha below 255

  @F-ICON-01 @SC-ICON-01c
  Scenario: The tinted icon is grey
    When icon-tinted.png is read
    Then red, green and blue are equal in every pixel

  @F-ICON-01 @SC-ICON-01d
  Scenario: The Android layers stay inside the safe circle
    When the two Android foreground layers are read
    Then every visible pixel is within 313 px of the centre
    And the monochrome layer has one colour and the car is cut out of the pack

  @F-ICON-01 @SC-ICON-01e
  Scenario: The configuration and the documents match the images
    When app.json, docs/app-icon.md and README.md are read
    Then app.json names the six files and uses the background #2563EB for the adaptive icon and the splash
    And README.md links to docs/app-icon.md and every referenced image exists
