Feature: Photos
  Up to three photos per parking, from the camera or the library, kept 30 days.

  @F-PHOTO-01 @SC-PHOTO-01a
  Scenario: One pair of buttons and the note
    Given the add parking screen is open
    Then "Take photo" and "Choose photo" show once each
    And the note about 30 days and the gallery is shown

  @F-PHOTO-01 @SC-PHOTO-01b
  Scenario: Taking a photo shows it on the form
    Given the add parking screen is open
    When the user takes a photo
    Then the photo shows with open and remove buttons
    And "Take photo" and "Choose photo" still show once each

  @F-PHOTO-01 @SC-PHOTO-01c
  Scenario: Photo buttons have labels and 48 dp targets
    Given one photo is attached
    Then every photo button has a label and is at least 48 dp wide and high

  @F-PHOTO-02 @SC-PHOTO-02a
  Scenario: The constants match the spec
    Then MAX_PHOTOS is 3, PHOTO_DAYS 30, PHOTO_MAX_SIDE 1600 and PHOTO_QUALITY 0.7

  @F-PHOTO-02 @SC-PHOTO-02b
  Scenario: No free place opens nothing
    Given no place is free
    When the user takes or chooses a photo
    Then the answer is E_PHOTO_LIMIT
    And neither the camera nor the library is opened

  @F-PHOTO-02 @SC-PHOTO-02c
  Scenario: Choosing several fills only the free places
    Given two places are free
    When the user chooses three photos
    Then two are attached and one is reported as left out

  @F-PHOTO-02 @SC-PHOTO-02d
  Scenario: A fourth photo is refused on save
    Given a save with four new photos
    When the parking is saved
    Then it is refused with E_PHOTO_LIMIT
    And no file and no record is written

  @F-PHOTO-02 @SC-PHOTO-02e
  Scenario: Removing one makes room for one
    Given a parking with three photos
    When one is removed and one is added in the same edit
    Then the parking holds three photos

  @F-PHOTO-02 @SC-PHOTO-02f
  Scenario: The screen never fills more than the free places
    Given the library returns more photos than there are free places
    When the user chooses photos
    Then only the free places are filled
    And no Take or Choose button is left when three photos are attached

  @F-PHOTO-02 @SC-PHOTO-02g
  Scenario: The limit message
    Given two photos are attached
    When the user chooses three more
    Then one is attached and "A parking can hold up to 3 photos." is shown

  @F-PHOTO-03 @SC-PHOTO-03a
  Scenario: A cancelled camera adds nothing
    When the user cancels the camera
    Then nothing is attached, processed or saved to the gallery

  @F-PHOTO-03 @SC-PHOTO-03b
  Scenario: A refused permission is reported
    Given camera permission is refused
    When the user takes a photo
    Then the answer says the camera is denied and nothing is attached
    And choosing from the library still works

  @F-PHOTO-03 @SC-PHOTO-03c
  Scenario: The camera adapter asks permission first
    Given the camera adapter
    When permission is granted, refused or the user cancels
    Then the camera opens only after a grant and the answers are taken, denied and cancelled

  @F-PHOTO-03 @SC-PHOTO-03d
  Scenario: The camera explanation on the screen
    Given camera permission is refused
    When the user takes a photo
    Then "Camera access is off. You can still choose a photo from your library." is shown as an alert
    And Choose photo attaches a photo

  @F-PHOTO-04 @SC-PHOTO-04a
  Scenario: A chosen photo is not saved again
    When the user chooses two photos
    Then both are attached
    And the gallery is asked only to pick, never to save

  @F-PHOTO-04 @SC-PHOTO-04b
  Scenario: The picker limit and no permission
    When the gallery adapter picks photos with 2 free places
    Then the system picker is opened with a selection limit of 2
    And no permission is requested

  @F-PHOTO-05 @SC-PHOTO-05a
  Scenario: Gallery first, app copy second
    When the user takes a photo
    Then the original is saved to the gallery
    And only after that the app copy is made

  @F-PHOTO-05 @SC-PHOTO-05b
  Scenario: Two photos make two gallery saves
    When the user takes two photos
    Then the gallery saved exactly two photos, one each

  @F-PHOTO-05 @SC-PHOTO-05c
  Scenario: Save with saveToLibraryAsync only
    Given save permission is already granted
    When a photo is saved
    Then saveToLibraryAsync is called once with the photo and no permission is asked

  @F-PHOTO-05 @SC-PHOTO-05d
  Scenario: Write-only permission when missing
    Given save permission is missing
    When a photo is saved
    Then write-only permission is requested
    And a refusal saves nothing and returns false

  @F-PHOTO-06 @SC-PHOTO-06a
  Scenario: Refused or failed save still attaches
    Given the gallery save is refused or throws
    When the user takes a photo
    Then the photo is attached and the result says it was not saved

  @F-PHOTO-06 @SC-PHOTO-06b
  Scenario: The adapter does not throw
    Given saveToLibraryAsync or the permission check fails
    When a photo is saved
    Then the adapter returns false

  @F-PHOTO-06 @SC-PHOTO-06c
  Scenario: The message on the screen
    Given the gallery save fails
    When the user takes a photo
    Then the photo is attached
    And "Added here, but not saved to your gallery" is shown

  @F-PHOTO-07 @SC-PHOTO-07a
  Scenario: Removing in an edit
    When a photo is removed in an edit and saved
    Then its file is gone
    And nothing was called on the gallery

  @F-PHOTO-07 @SC-PHOTO-07b
  Scenario: Expiring
    When photos expire during clean-up
    Then nothing was called on the gallery or the camera

  @F-PHOTO-07 @SC-PHOTO-07c
  Scenario: The removal confirmation
    Given a photo is attached
    When the user presses Remove
    Then a confirmation titled "Remove this photo?" says "Your gallery copy stays."
    And Cancel keeps the photo and Remove takes the photo away
    And the gallery was not called

  @F-PHOTO-08 @SC-PHOTO-08a
  Scenario: Resize rule
    When sizes are fitted to 1600 px
    Then the longest side is at most 1600 and small photos are not enlarged

  @F-PHOTO-08 @SC-PHOTO-08b
  Scenario: An unreadable taken photo
    Given the image cannot be decoded
    When the user takes a photo
    Then the answer is E_IMAGE with the plain message
    And nothing is stored and the temporary file is deleted

  @F-PHOTO-08 @SC-PHOTO-08c
  Scenario: One unreadable photo among several
    Given three photos are chosen and one cannot be decoded
    Then the whole choice is refused with E_IMAGE
    And every temporary file is deleted

  @F-PHOTO-08 @SC-PHOTO-08d
  Scenario: The message on the screen
    Given the image cannot be decoded
    When the user takes a photo
    Then the plain message shows and no photo is added
    And no path is shown

  @F-PHOTO-09 @SC-PHOTO-09a
  Scenario: The store absorbs a missing file
    When a missing file is read or removed
    Then nothing throws and reading gives nothing

  @F-PHOTO-09 @SC-PHOTO-09b
  Scenario: Database first, file second
    When a photo is removed in an edit
    Then the database changes before the file is removed
    And a file that cannot be removed does not fail the save

  @F-PHOTO-09 @SC-PHOTO-09c
  Scenario: Deleting a parking
    When a parking with photos is deleted
    Then the photo rows and files are gone

  @F-PHOTO-09 @SC-PHOTO-09d
  Scenario: Deleting with a missing file
    Given a photo file is already gone
    When the parking is deleted
    Then it works

  @F-PHOTO-09 @SC-PHOTO-09e
  Scenario: A restored database without files
    Given a database whose photo files are missing
    Then the records and photo counts still show
    And clean-up and delete work

  @F-PHOTO-09 @SC-PHOTO-09f
  Scenario: The photo of a missing file
    Given a saved photo whose file is gone
    When the edit screen opens
    Then the photo shows "Photo not available" and a Remove button
    And no error is shown

  @F-PHOTO-09 @SC-PHOTO-09g
  Scenario: The list row of a missing file
    Given the first photo file is gone
    When the list opens
    Then the row shows no thumbnail and no error

  @F-PHOTO-10 @SC-PHOTO-10a
  Scenario: A failed write changes nothing
    Given a parking with a photo
    When an update with a duplicate file name fails
    Then the parking and its photo rows are unchanged

  @F-PHOTO-10 @SC-PHOTO-10b
  Scenario: Files and rows on save
    When a parking is saved with two new photos
    Then both files exist and both rows carry today

  @F-PHOTO-10 @SC-PHOTO-10c
  Scenario: A failed database write removes the new files
    Given the database write fails
    When a parking is saved with photos
    Then no file is left and no parking is kept

  @F-PHOTO-10 @SC-PHOTO-10d
  Scenario: A failed file write removes the earlier files
    Given the second file cannot be written
    When a parking is saved with two photos
    Then the first file is deleted and nothing is saved

  @F-PHOTO-10 @SC-PHOTO-10e
  Scenario: A failed edit keeps the old record
    Given a saved parking with a photo
    When an edit with a new photo fails
    Then the old record, row and file remain and only the new file is deleted

  @F-PHOTO-10 @SC-PHOTO-10f
  Scenario: No file before Save
    Given a photo is attached to the new form
    Then no file exists in the store
    When the user presses Save
    Then the parking has the photo and one file exists

  @F-PHOTO-10 @SC-PHOTO-10g
  Scenario: Removing a saved photo takes effect on Save
    Given a saved parking with two photos
    When the user removes one and presses Save
    Then its row and file are deleted
    And the gallery is not called

  @F-PHOTO-11 @SC-PHOTO-11a
  Scenario: The day 30 and day 31 rule
    Then a photo added 30 days ago is kept and one added 31 days ago is expired

  @F-PHOTO-11 @SC-PHOTO-11b
  Scenario: Expired rows in the repository
    Given photos added before and after the cutoff and a most recent parking
    When expired photos are listed
    Then only old photos of older parkings are listed

  @F-PHOTO-11 @SC-PHOTO-11c
  Scenario: Day 30 and day 31 in clean-up
    Given a photo added on a given day
    When the clock is 30 days later
    Then it is kept
    When the clock is 31 days later
    Then it is deleted

  @F-PHOTO-11 @SC-PHOTO-11d
  Scenario: The most recent parking keeps old photos
    Given the most recent parking has a photo older than 30 days
    When clean-up runs
    Then that photo stays and the older parking loses its photo

  @F-PHOTO-11 @SC-PHOTO-11e
  Scenario: An expired photo leaves the record
    When a photo expires
    Then the parking record is unchanged

  @F-PHOTO-12 @SC-PHOTO-12a
  Scenario: Deleting rows by file name
    When photo rows are deleted by file name
    Then the other rows and the parking stay

  @F-PHOTO-12 @SC-PHOTO-12b
  Scenario: Unused files are removed
    Given two files that no record uses
    When clean-up runs
    Then they are deleted and used files stay

  @F-PHOTO-12 @SC-PHOTO-12c
  Scenario: No timer
    When clean-up runs
    Then no timer is left

  @F-PHOTO-12 @SC-PHOTO-12d
  Scenario: After the first screen
    Given expired photos
    When the home screen opens
    Then clean-up runs once, after the rows are shown
    And the expired photo is gone

  @F-PHOTO-13 @SC-PHOTO-13a
  Scenario: The service recovers a pending camera photo or picker photo
    Given Android kept a camera result
    When pending results are recovered
    Then the photo is attached, saved to the gallery once and its temporary file deleted
    And a second recovery returns nothing
    Given Android kept a result that came from the photo picker
    When pending results are recovered
    Then the photo is attached, the gallery is not called and its temporary file is deleted

  @F-PHOTO-13 @SC-PHOTO-13b
  Scenario: The adapter reads the pending result
    Given pending results with a photo, a cancel and an error
    When they are recovered
    Then only the photos are returned
    And the camera-open mark, an empty file named camera-open in the cache folder that exists only while the camera is open, is cleared, also when reading fails
    And a held-back result found without the mark is returned as not taken

  @F-PHOTO-13 @SC-PHOTO-13c
  Scenario: The form attaches it on open
    Given Android kept a camera result
    When the new parking form opens
    Then the form shows the photo as photo 1

  @F-PHOTO-14 @SC-PHOTO-14a
  Scenario: Write, list, read, remove
    When photos are written, listed, read and removed
    Then each answer matches

  @F-PHOTO-14 @SC-PHOTO-14b
  Scenario: removeAll
    When removeAll is called
    Then no photo is left

  @F-PHOTO-14 @SC-PHOTO-14c
  Scenario: Both implementations run the suite
    Then the suite runs on the file store and the fake

  @F-PHOTO-14 @SC-PHOTO-14d
  Scenario: The file store folder
    When two photos are written and removeAll is called
    Then files outside the photo folder stay

  @F-PHOTO-15 @SC-PHOTO-15a
  Scenario: Rows saved with the parking
    When a parking is saved with two photos
    Then two rows are listed by position

  @F-PHOTO-15 @SC-PHOTO-15b
  Scenario: Add and remove in one update
    When an update adds one photo and removes two
    Then positions are 1 and 2

  @F-PHOTO-15 @SC-PHOTO-15c
  Scenario: Rows leave with the parking
    When a parking is deleted
    Then its photo rows are gone

  @F-PHOTO-15 @SC-PHOTO-15d
  Scenario: The list summary
    Given two parkings, one with two photos
    Then the summary has the count and first file of that one

  @F-PHOTO-15 @SC-PHOTO-15e
  Scenario: Both implementations run the suite
    Then the suite runs on SQLite and the fake

  @F-PHOTO-16 @SC-PHOTO-16a
  Scenario: No photos, no count
    Given a parking without photos
    Then its list item has a count of 0 and no first photo

  @F-PHOTO-16 @SC-PHOTO-16b
  Scenario: The viewer
    Given a saved parking with two photos
    When the user opens photo 1
    Then the viewer shows "Photo 1 of 2"
    When the user presses Close
    Then the viewer is gone

  @F-PHOTO-16 @SC-PHOTO-16c
  Scenario: List thumbnail and count
    Given a parking with three photos and one without
    Then one thumbnail and the label "3 photos" show
