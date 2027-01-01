# UIUX.md: Parking Log look and feel

Values here move into one theme file, `src/shared/theme`. Components read the theme and contain no raw colour, size or spacing literals. SPEC.md section 10 defines the screens.

## 1. Source and choices

The design-system search (ui-ux-pro-max-skill at commit c5bf3c9, query "parking log utility mobile", then `--stack react-native`) suggested a Minimalism and Swiss style: clean, spacious, high contrast, sans-serif, blue primary. Used from it: the blue primary, the minimal style, the 4.5:1 text contrast rule, `Pressable`, `hitSlop` for small icons and explicit accessibility roles. For Part 2 the same tool was run again (`--design-system -p "Parking Log"` and `--stack react-native`). The query "photo slot viewer image gallery" found no stack rows, so the stack was searched with "images", "list accessibility" and "touch". Used from those rows: give every image a fixed width and height (no layout shift), an explicit resize mode, an accessibility role and label on every image and button, `Pressable` and `hitSlop` for small controls. The skills animate-expo and break-ui were read as advice only: no photo animation is added (section 7), and the worst cases below come from break-ui (0, 1 and 3 photos, a missing file, a very wide and a very tall photo, font scale 2, 320 dp). Not used: its Pattern section (a landing-page funnel), its green and red accents (one accent only), the Inter font (it needs a font package; the system font is used) and web hover states.

For Part 3 the Hallmark review checklist (SPEC.md section 8.2, row E) was read as advice for app screens and charts. Used: the rules for states, charts, dark mode, structure and text. Not used: the website rules, its scripts, themes, photos and design tokens, because Hallmark is made for websites and this app has its own theme file. Where Hallmark and this file differ, this file wins.

One accent colour: blue. Red is used only for errors and destructive actions, as a status colour and not as a second accent.

## 2. Colour (WCAG 2.2 AA)

Contrast ratios were computed with the WCAG relative luminance formula. Text needs 4.5:1, large text and non-text parts (borders of inputs, icons, focus ring) need 3:1.

### Light

| Token | Value | Use | Contrast |
|---|---|---|---|
| background | #F8FAFC | Screen | text 17.06:1 |
| surface | #FFFFFF | Cards, rows, sheets | text 17.85:1 |
| text | #0F172A | Main text | see above |
| textMuted | #475569 | Secondary text, dates | 7.58:1 on surface |
| accent | #2563EB | Buttons, links, selected state, focus ring | 5.17:1 on surface |
| onAccent | #FFFFFF | Text on accent | 5.17:1 |
| error | #B91C1C | Error text, Delete | 6.47:1 on surface |
| onError | #FFFFFF | Text on error | 6.47:1 |
| controlBorder | #64748B | Input and checkbox borders | 4.76:1 on surface |
| divider | #E2E8F0 | Row separators (decoration only) | n/a |
| disabled | #94A3B8 | Disabled fill; disabled text is exempt | n/a |
| dotOn | #2563EB | Filled strength dot (Part 3) | 4.94:1 on background |
| dotOff | #64748B | Empty dot outline | 4.76:1 on surface |
| cover | #F8FAFC | Neutral app switcher cover | n/a |

### Header

The home screen header follows the colour mode: background is `surface`, the bottom border is `divider`, and the title and tint are `text`. Light: #FFFFFF, #E2E8F0, #0F172A. Dark: #111A2E, #243049, #F1F5F9. It matches the tab bar. A white header above a dark screen made the light status bar text hard to read (T-UI-012, T-UI-013).

### Dark

| Token | Value | Use | Contrast |
|---|---|---|---|
| background | #0B1220 | Screen | text 17.09:1 |
| surface | #111A2E | Cards, rows, sheets | text 15.83:1 |
| text | #F1F5F9 | Main text | see above |
| textMuted | #A3B1C6 | Secondary text, dates | 7.98:1 on surface |
| accent | #60A5FA | Buttons, links, selected state, focus ring | 6.82:1 on surface |
| onAccent | #0B1220 | Text on accent | 7.36:1 |
| error | #FCA5A5 | Error text, Delete | 9.14:1 on surface |
| onError | #0B1220 | Text on error | 9.86:1 on error |
| controlBorder | #7C8CA5 | Input borders | 5.08:1 on surface |
| divider | #243049 | Row separators (decoration only) | n/a |
| disabled | #64748B | Disabled fill | n/a |
| dotOn | #60A5FA | Filled strength dot | 6.82:1 |
| dotOff | #7C8CA5 | Empty dot outline | 5.08:1 |
| cover | #0B1220 | Neutral app switcher cover | n/a |

State is never shown by colour alone: errors have text and an icon, selected rows have a check mark, the trend has an arrow and a word, strength has dots and a spoken label.

## 3. Type

System font (San Francisco on iOS, Roboto on Android). All sizes are scaled by the system text size. No fixed heights on text containers.

| Role | Size | Weight | Line height |
|---|---|---|---|
| title | 24 | 700 | 32 |
| heading | 18 | 600 | 26 |
| body | 16 | 400 | 24 |
| label | 14 | 600 | 20 |
| caption | 13 | 400 | 18 |

Minimum text size is 13. Field labels are always visible above the field; a placeholder is never the only label.

## 4. Spacing, shape and size

| Token | Value (dp) |
|---|---|
| space1 | 4 |
| space2 | 8 |
| space3 | 12 |
| space4 | 16 |
| space5 | 24 |
| space6 | 32 |
| radius | 12 |
| radiusSmall | 8 |
| borderWidth | 1 |
| focusRingWidth | 2 |
| minTouch | 48 |
| iconSize | 24 |
| thumbnail | 56 |

- Screen side padding is 16. Rows have 12 vertical padding inside a 48 dp minimum height.
- Every button, row and icon button is at least 48 by 48 dp. A smaller icon uses `hitSlop` to reach 48.
- Content respects safe areas on all sides. The form scrolls, and the focused field and the Save button stay reachable with the keyboard open.
- Primary actions ("Add parking", "Save") sit in the lower third of the screen, within thumb reach, above the safe-area inset.
- Edge to edge (Android 15 and later draws behind the system bars). The scrolling content of every sheet gets the bottom inset added to its bottom padding, so the last row clears the navigation bar or gesture bar (F-UI-14). The photo viewer pads its header and picture by all four insets. Both read the insets from the safe-area provider of the root layout and use the plain padding when there is none.

## 5. Components and states

Every component has the states below. Tests use hard data (an 80-character name, a 20-character lot, one item, none, many, font scale 2) in tests only.

| Component | Empty | Loading | Error | Filled | Long content |
|---|---|---|---|---|---|
| Parking list | One sentence centred above "Add parking"; header "Parking" | Plain row skeletons without motion | "Could not load your parkings." with a Try again button | Rows grouped by month | Building name wraps up to 2 lines then ends with an ellipsis; row grows with text size |
| Building list sheet | "Type a name to add your first building." | Skeleton rows | Plain message with retry | Home row on top, buildings, filter box | Names wrap to 2 lines |
| Zone list sheet | "Add zone" row only | Skeleton rows | Plain message with retry | Zones then "Add zone". "Delete" asks first: "Delete <name>?", "This cannot be undone." | Names wrap |
| Level dropdown | Placeholder text "Choose level" with visible label "Level" | n/a (local list) | Message beside the field | Selected value, A or B choice for 1 to 21 on one line (none, A, B share the width, 390 dp, normal text). The list has small group headings: Used here (only when used levels exist), Open air, Basement, Levels, Other | Other text up to 20 characters wraps |
| Lot field | Visible label "Lot number" | n/a | "Enter the lot number" beside the field with an error icon | Typed text | 20 characters fit; stacks below level at large text |
| Date row | Today | n/a | Message beside the date | Date with previous and next buttons; next disabled on today | Date text wraps below the buttons at large text |
| Save button | Enabled | Disabled with "Saving" while the write runs, blocks a second tap | Error message above the button | "Save" | Label wraps |
| Dialogs | n/a | n/a | n/a | Title, one sentence, two buttons of 48 dp, destructive button uses error colour | Text scrolls |

- Photo states are in section 5.2. Trends states are in section 9.

### 5.1 Screen that shows when the database does not open

It replaces the app until the database opens. One heading with the alert role, one button of 48 dp, no other control. It is a full screen, not a dialog.

| Case | Heading | Button | Dialog after the button |
|---|---|---|---|
| The file is damaged (E_DB_DAMAGED) | "The saved data looks damaged. A copy was kept. Nothing was deleted." or, when no copy could be made, "The saved data looks damaged. No copy could be made. Nothing was deleted." | "Start again" (danger style) | Title "Start again?", text "The saved parkings on this phone will be removed and cannot be recovered.", buttons "Cancel" and "Remove and start again" (destructive) |
| Any other failure | "Something went wrong. Nothing was changed." | "Try again" | none, it opens the database again and deletes nothing |
| A file could not be removed during Start again | The plain message of the failure | "Try again" | none |

- "Start again" is never shown for a failure that is not damage.
- While the database opens again the screen shows only the background, so a second tap cannot start a second open.
- Focus: a 2 dp accent ring on every focusable control (keyboard and switch access).
- Pressed state: surface darkens (light) or lightens (dark) by one step; no scale tricks.
- Disabled controls keep their label and are announced as disabled.

### 5.2 Photos (Part 2)

The photos sit in one row under the lot number and date on the add and edit screen, with a heading "Photos". The row wraps at large text or on 320 dp. One pair of buttons sits under the photos. Colours come only from `src/shared/theme/index.ts`; sizes are new theme tokens (`photoSlot` 96 dp, `photoRadius` = radiusSmall). Nothing has a fixed text height.

| State | What the user sees | Accessibility |
|---|---|---|
| Fewer than 3 photos | One "Take photo" button and one "Choose photo" button of at least 48 dp, once each under the photos. They sit side by side and stack when the width or the text size needs it; the words wrap, nothing has a fixed height | Buttons are labelled "Take photo" and "Choose photo", with no slot number |
| A photo | The photo thumbnail (96 dp square, cover) and below it a "Remove" word button (48 dp target) | Thumbnail is a button labelled "Open photo 1 of 2"; remove is "Remove photo 1" |
| 3 photos | No Take or Choose buttons | The note below still shows |
| Missing file (restored database, file removed) | The photo shows a plain surface with the word "Photo not available" and the Remove button. No error dialog | Label "Photo 1 not available" |
| Loading thumbnail | Plain surface of the same size, no motion | none |
| Camera permission refused | Under the buttons: "Camera access is off. You can still choose a photo from your library." The "Choose photo" button keeps working | Message has the alert role |
| Photo cannot be used (E_IMAGE) | "That photo could not be used. Please choose another." under the buttons, nothing is attached | Alert role |
| Fourth photo (E_PHOTO_LIMIT) | "A parking can hold up to 3 photos." When choosing several, only the free places are filled and this message tells the rest was left out | Alert role |
| Gallery save refused or failed | The photo is attached and the message "Added here, but not saved to your gallery" shows once under the buttons | Status role, polite |
| Saving | Save is disabled with "Saving"; photo buttons are disabled while photos are processed | Disabled state announced |
| Note | One caption at the end of the section: "Kept in the app for 30 days. Photos you take are also saved to your gallery." | Plain text, textMuted |

- Viewer: a full-screen view opened from a photo. Background is `background`, the photo is shown whole (contain) with fixed size from the window, a "Close" button of 48 dp in the top corner inside the safe area, and the text "Photo 1 of 3". No zoom, no swiping and no sharing (nothing can leave the app). The Android back button closes it. Like every sheet it is covered by the app cover while the app is inactive (`useAppInactive`), because it is a modal window above `AppCover`.
- Remove confirmation: title "Remove this photo?", text "It is deleted from this app. Your gallery copy stays.", buttons "Cancel" and "Remove" (destructive, error colour). Removal in the form is shown at once but is final only after Save (see design).
- List row: the first photo thumbnail (56 dp) at the end of the row. With more than one photo a small count such as "3" sits on the thumbnail, with the spoken label "3 photos". A missing file shows no thumbnail and no count for that photo. Rows without photos look as in Part 1.
- Worst cases checked by tests: 0, 1, 3 photos; a missing file; a photo that cannot be decoded; font scale 2; 320 dp.

## 6. Icons and imagery

No icon package is added (D-05). The few icons (home, check, back, close, arrows, warning) are small shared components drawn with plain views, each with its own accessibility label; no emoji as icons. Home uses a house icon with the label "Home". The app icon and splash show a car on a yellow tissue pack, with no text, on the accent blue #2563EB (dark iPhone version on navy, tinted version in grey). They are generated by `scripts/make-icons.mjs`. The adaptive background and the splash background are #2563EB. `docs/app-icon.md` lists the icon colours and the reasons. The app keeps its blue theme and one accent colour; the icon yellow is used in the icon and the splash only, never in the app screens.

## 7. Motion

Rare and short. Allowed: a 150 ms fade for sheets and dialogs, a 100 ms press feedback. No looping or parallax motion. When the system asks for reduced motion, all transitions are instant.

## 8. Accessibility rules

- WCAG 2.2 AA contrast as in section 2. Automated checks do not prove conformance and no compliance claim is made.
- Every button, image and chart bar has an accessibility label and a role.
- Validation messages are beside the field and announced as an alert. When Save finds several problems, all are shown at once and only the first (building, zone, level, lot number, date) is announced.
- List rows say "Level 3A" for numbered levels, in the text and in the spoken label.
- Everything works without dragging. Reordering and swiping are not used.
- The layout survives the largest system text and a 320 dp wide screen.
- Words stay plain: "Add parking", "Save", "Delete", "Set home", "Add zone", "Enter the lot number". No "demo" wording and no invented names, addresses or testimonials.

### 8.1 Large screens and the policy line (Part 4)

- Every screen keeps its content at most 640 dp wide (`MAX_CONTENT_WIDTH`) and centred, so a tablet and a landscape phone show the phone layout. At 320 dp wide or 360 dp high the content still scrolls to its last element.
- The back gesture and the Close button of the form ask "Discard changes?" when something was typed. A sheet or the photo viewer closes first.
- The building list ends with one small "Privacy policy" line: `caption` type, accent colour, link role, a 48 dp touch target, centred below "Delete all my data". It opens the policy page in the browser.
- The policy page (`docs/privacy/index.html`) is a plain text page in the system font with the light and dark palettes of section 2, no image, script or hero. It was not opened in a browser in the sandbox.

## 9. Trends and chips (Part 3)

Source: the ui-ux-pro-max search (skill C) could not be run for Part 3 because its repository is unreachable from the sandbox (SPEC 8.2, S4.5). It is skipped and the design below comes from this file, the existing theme and the skills animate-expo and break-ui, read as advice. The tab bar has two tabs, "Parking" and "Trends". Only tokens of `src/shared/theme/index.ts` are used. New size tokens go into the same file: `barMaxHeight` 120 dp, `barMinHeight` 4 dp (a zero week still shows a thin line and the count 0), `dot` 10 dp, `meterHeight` 8 dp. Colours are the existing `accent`, `dotOn`, `dotOff`, `divider`, `surface`, `background`, `text`, `textMuted`, `error`. Contrast is as in section 2: bars and filled dots use `accent` and `dotOn` (at least 3:1 against `surface`), empty dots use `dotOff` outlines (at least 3:1), every number and word uses `text` or `textMuted` (at least 4.5:1). No new colour is added, so light and dark pass as before.

### 9.1 Layout of the Trends tab

The tab bar shows the two names only, in the `label` type, centred, with no icon and no empty icon space.

One scrolling screen on `background`, 16 dp side padding, safe areas respected, header "Trends". From the top:

1. The range switch: two radio buttons "4 weeks" and "8 weeks" side by side (they stack at large text), each at least 48 dp high, the selected one filled with `accent` and a check mark. Default 4 weeks.
2. Two figures on one row (stacked at large text): "Total parkings" and "Different buildings", the number in `title` type and the label in `caption`.
3. The week chart: one bar per 7-day block, oldest at the left, the last block ends today. Each bar is a column with the count above it (label type) and the start date under it ("18 May", caption). Bar height is count divided by the largest count times `barMaxHeight`, never below `barMinHeight`. A bar has a flat foot on the shared baseline and rounded top corners only (`radiusSmall`). Every count and figure on the tab uses tabular digits, so a number keeps its width when the range changes. 4 bars share the width. 8 bars share it too, from 320 dp at normal text size: a column is at least `barNarrowWidth` (28 dp, grows with the text size) and its date stands on two lines, the day above the month. When large text makes the chart wider than the screen it scrolls sideways and opens at the newest week. The bar of a week with no parking is a `barMinHeight` line in `divider`. Each bar is one accessible element: "Week from Mon 18 May 2026, 3 parkings". The chart has no axis lines and no animation.
4. "Most used buildings" (heading type): up to 5 rows, each with the building name (wraps, never cut), the count at the end, a Home icon for the Home building, and a proportional meter under the name (`meterHeight`, `accent` on `divider`). Row label "Mall One, 12 parkings" and ", Home" when it is Home.
5. "Where you usually park" (heading type): one card (`surface`, radius, 12 dp padding) per building, Home first. The card title is the building name (wraps). Each line is a row of at least 48 dp: the level text with the zone ("Green Zone, B2", wraps), five dots (filled `dotOn`, empty `dotOff` outline), then the trend arrow and the word "Up", "Down" or "Same" in a column of at least `trendWidth`, so the dots of all lines stand under each other. The content is centred in the row. The arrow is drawn with plain views like the other icons. A line with no trend shows no arrow and no word. Each line is one accessible element: "Green Zone, B2, strength 4 of 5, trend up" (no trend part when there is none). Fewer than 3 levels give fewer lines. No lot numbers anywhere.
6. Nothing else. No chart legend, no tooltips.

Meaning is never colour alone: trend has an arrow and a word, strength has dots and a spoken label, Home has an icon and a word in the label.

### 9.2 States

| State | What the user sees |
|---|---|
| Loading | The switch is shown. Below it one line "Loading trends" with the status role. No skeleton motion |
| Error | "Trends could not be loaded." (alert role) and a "Try again" button of 48 dp |
| Empty range | The switch, then "No parkings in the last 4 weeks." (or 8). Figures, chart and building list are hidden. Cards still show when a building has a memory. With no cards, nothing else shows |
| Filled | As in 9.1 |
| One item | One bar with the others at 0, one building row, one card with one line |
| Long content | An 80-character building name wraps fully in rows and in a card title. Level texts of 20 characters wrap. Font scale 2 stacks the figures and the switch and scrolls the chart sideways. At 320 dp nothing is cut off |

### 9.3 Chips on the form

After a building is chosen, up to 3 chips sit directly below the Building dropdown (after the zone when there is one), under a small caption "Usual here" (caption type). A chip is a button of at least 48 dp, radius `radius`, `surface` with a 1 dp `controlBorder` border and `text` words, for example "Green Zone, B2". Chips wrap to the next line at large text. Pressed state darkens one step (section 5.1). The accessibility label is "Use Green Zone, B2" with the role button. A tap fills zone and level and nothing else, and the lot number is never touched or suggested. A chip never fills by itself. With no history for the building the caption and the chips are not shown. Changing the building replaces the chips.

### 9.4 Parking list footer

One quiet line at the end of the list, `caption` type in `textMuted`, centred, 16 dp above the bottom inset: "Records are kept for 60 days." It is not a button. It is not shown in the empty state.

### 9.5 Motion and reduced motion

Part 3 adds no animation. The only change on a tap is the pressed state and the selected state of the switch, both instant (the 100 ms press feedback of section 7 stays). Nothing needs a reduced-motion branch because there is no motion to remove.

## 10. User journeys

What a driver wants to do, step by step, and what the app shows. They were written from the requirements and the finished screens, not from interviews with users. Each journey is one end-to-end test that runs on an emulator, so a screen change that breaks a journey is noticed. A new screen or a changed path starts here, before the code.

The user is one driver who parks in the same few buildings, holds the phone in one hand and has little time.

### 10.1 My first parking

- **Goal:** save where I parked, in a new app.
- **Steps:** Add parking, type a new building name and add it, choose level 3A, type the lot number, Save. The list shows "Level 3A, Lot 12". Trends shows the building. Later: correct the lot, delete the parking, mark the building as Home, delete everything. Saving takes 9 taps and two short texts.
- **Can go wrong:** the list is empty and gives no hint. It says "No parking saved yet." above "Add parking", and the building list says how to add the first building.
- **Test:** T-JNY-001, in light and dark mode

### 10.2 Back at a building I know

- **Goal:** save a parking with as little typing as possible.
- **Steps:** Add parking, choose the building, tap the usual level, type the lot number, Save: 6 taps and one short text.
- **Can go wrong:** the app fills in a wrong level or an old lot. Nothing is filled without a tap, and a lot number is never suggested.
- **Test:** T-JNY-002

### 10.3 A large building with zones

- **Goal:** remember the zone too.
- **Steps:** choose the building, Add zone, type its name, choose the level, type the lot number, Save. The list shows "Green Zone, B1, Lot 7". A renamed zone shows its new name on the saved parking.
- **Can go wrong:** I delete a zone that a parking needs. The app refuses and says why. An unused zone is deleted after a question.
- **Test:** T-JNY-003

### 10.4 I forgot to save it yesterday

- **Goal:** save it with the right date.
- **Steps:** Add parking, Previous day, fill in the rest, Save. The list shows yesterday's date.
- **Can go wrong:** I choose a day that has not come. The button for the next day is off on today.
- **Test:** T-JNY-004

### 10.5 I change my mind

- **Goal:** leave the form without losing something by accident.
- **Steps:** type something, tap Close or the back button of the phone. The app asks "Discard changes?". "Keep editing" keeps the text, "Discard" leaves.
- **Can go wrong:** the question is asked when nothing was typed. Then the form closes at once.
- **Test:** T-JNY-005

### 10.6 I miss a field

- **Goal:** learn what is missing in one go.
- **Steps:** Save an empty form. The app names the building, the level and the lot number at once, each beside its field. Fill them in and Save.
- **Can go wrong:** a message stays after the field was filled in. It goes away with the change.
- **Test:** T-JNY-006

### 10.7 I tidy my building list

- **Goal:** correct a name and remove what I do not need.
- **Steps:** open the building list, Edit, Rename, save the name. The saved parking shows the new name. Delete a building that was never used.
- **Can go wrong:** I delete a building that has parkings. The app refuses and says why.
- **Test:** T-JNY-007

### 10.8 A photo helps me find the car

- **Goal:** keep a picture with the parking.
- **Steps:** Choose photo, pick one, open it full screen, Save. Later: Remove, confirm, Save.
- **Can go wrong:** I think the picture in my gallery is deleted too. The question says "Your gallery copy stays."
- **Test:** T-JNY-008. Taking a photo with the camera is a manual check in `docs/release-tests.md`.
