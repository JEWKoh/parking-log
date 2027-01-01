# Part 6 requirements: journeys

Source of truth for contracts, limits and constants is SPEC.md. The journeys are in UIUX.md section 10. This Part changes no screen and no data of the app. It tests the built app on an emulator.

The ID format is the one written at the top of `.kiro/specs/part-4-store/requirements.md`. New here: a test is a Jest test or a Maestro flow whose `name` starts with a T-ID. Areas: JNY (functional flows), DEV (technical flows on a device), CI.

## Functional: what the user does

### F-JNY-01: My first parking   (Part 6)

- R1. THE end-to-end test of the main flow SHALL pass on the built app: it walks through the first parking, Trends, Home and delete everything.

Scenarios: SC-JNY-01a
Tests: T-JNY-001

### F-JNY-02: A usual level   (Part 6)

- R1. THE end-to-end test of a usual level of a known building SHALL pass on the built app: it fills zone and level with one tap and never suggests a lot number.

Scenarios: SC-JNY-02a
Tests: T-JNY-002

### F-JNY-03: Zones   (Part 6)

- R1. THE end-to-end test of a building with zones SHALL pass on the built app: it saves the zone, refuses to delete a used zone, deletes an unused one and shows a new name on saved parkings.

Scenarios: SC-JNY-03a
Tests: T-JNY-003

### F-JNY-04: Yesterday   (Part 6)

- R1. THE end-to-end test of a parking of yesterday SHALL pass on the built app: it saves the day before and offers no day after today.

Scenarios: SC-JNY-04a
Tests: T-JNY-004

### F-JNY-05: Discard   (Part 6)

- R1. THE end-to-end test of leaving a form with changes SHALL pass on the built app: it asks first on Close and on the back button, and asks nothing when nothing changed.

Scenarios: SC-JNY-05a
Tests: T-JNY-005

### F-JNY-06: Missing details   (Part 6)

- R1. THE end-to-end test of an empty form SHALL pass on the built app: it names the building, the level and the lot number at once.

Scenarios: SC-JNY-06a
Tests: T-JNY-006

### F-JNY-07: Buildings   (Part 6)

- R1. THE end-to-end test of the building list SHALL pass on the built app: it renames a building everywhere, refuses to delete a used one and deletes an unused one.

Scenarios: SC-JNY-07a
Tests: T-JNY-007

### F-JNY-08: A photo   (Part 6)

- R1. THE end-to-end test of a photo from the phone's picker SHALL pass on the built app: it attaches, opens and removes it.

Scenarios: SC-JNY-08a
Tests: T-JNY-008

## Technical: what the app withstands

### NF-DEV-01: Restart   (Part 6)

- R1. A saved parking SHALL be there after the app was stopped and started again.

Scenarios: SC-DEV-01a
Tests: T-DEV-001

### NF-DEV-02: Camera refused   (Part 6)

- R1. WHEN the camera permission is refused THE app SHALL say so and the photo library SHALL stay available.

Scenarios: SC-DEV-02a
Tests: T-DEV-002

### NF-DEV-03: Hostile text   (Part 6)

- R1. Code typed as a building name SHALL be stored and shown as plain text.

Scenarios: SC-DEV-03a
Tests: T-DEV-003

### NF-DEV-04: Small screen   (Part 6)

- R1. At 320 dp wide with font scale 2 and the three-button bar THE user SHALL reach every field and the last row of every list.

Scenarios: SC-DEV-04a
Tests: T-DEV-004

### NF-DEV-05: Landscape   (Part 6)

- R1. THE user SHALL be able to save a parking and read Trends in landscape.

Scenarios: SC-DEV-05a
Tests: T-DEV-005

### NF-DEV-06: Old data   (Part 6)

- R1. WHEN a database of the first version is on the phone THE app SHALL open it, keep its newest parking, delete the records older than 60 days and offer their levels as usual levels.

Scenarios: SC-DEV-06a
Tests: T-DEV-006

### NF-DEV-07: Many records   (Part 6)

- R1. With 600 parkings and 300 photos THE list SHALL open and scroll and Trends SHALL count them. The start time is measured and reported.

Scenarios: SC-DEV-07a
Tests: T-DEV-007

### NF-DEV-08: Backup and restore   (Part 6)

- R1. WHEN the app is installed again after a backup of Android THE saved parking SHALL be there.

Scenarios: SC-DEV-08a
Tests: T-DEV-008

## The flows themselves

### NF-CI-19: The flows fit the screens   (Part 6)

- R1. Every flow in `.maestro` SHALL be replayed in Node on the real screens with the real SQL, in the required job test, so a changed text fails a pull request without an emulator.
- R2. THE replay SHALL fail at a text that is not shown and at a tap that fits no control or more than one.
- R3. Every journey of UIUX.md section 10 SHALL have exactly one flow, and every flow its own T-ID.

Scenarios: SC-CI-19a, SC-CI-19b, SC-CI-19c
Tests: T-CI-035, T-CI-036, T-CI-037

### NF-CI-20: The journeys run on an emulator   (Part 6)

- R1. `scripts/device-journeys.sh` SHALL run every flow once. A failed flow SHALL NOT stop the next one, SHALL be named with its failed step in an annotation, and SHALL fail the job.
- R2. THE script SHALL set the screen back after the small-screen and landscape flows. It SHALL fail when a screenshot of the landscape flow is not wider than high.
- R3. THE test data SHALL come from the app's own migrations and hold made-up data only.
- R4. THE device-check workflow SHALL run the script on a second emulator with the same settings, also after a failure of the main flow, and stay optional, with no retry.

Scenarios: SC-CI-20a, SC-CI-20b, SC-CI-20c
Tests: T-CI-038, T-CI-039, T-CI-040

## Records
