# UIUX.md: Parking Log look and feel

Values here move into one theme file, `src/shared/theme`. Components read the theme and contain no raw colour, size or spacing literals. SPEC.md section 10 defines the screens.

## 1. Source and choices

The design-system search (ui-ux-pro-max-skill at commit c5bf3c9, query "parking log utility mobile", then `--stack react-native`) suggested a Minimalism and Swiss style: clean, spacious, high contrast, sans-serif, blue primary. Used from it: the blue primary, the minimal style, the 4.5:1 text contrast rule, `Pressable`, `hitSlop` for small icons and explicit accessibility roles. For Part 2 the same tool was run again (`--design-system -p "Parking Log"` and `--stack react-native`). The query "photo slot viewer image gallery" found no stack rows, so the stack was searched with "images", "list accessibility" and "touch". Used from those rows: give every image a fixed width and height (no layout shift), an explicit resize mode, an accessibility role and label on every image and button, `Pressable` and `hitSlop` for small controls. The skills animate-expo and break-ui were read as advice only: no photo animation is added (section 7), and the worst cases below come from break-ui (0, 1 and 3 photos, a missing file, a very wide and a very tall photo, font scale 2, 320 dp). Not used: its Pattern section (a landing-page funnel), its green and red accents (one accent only), the Inter font (it needs a font package; the system font is used) and web hover states.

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

## 5. Components and states

Every component has the states below. Tests use hard data (an 80-character name, a 20-character lot, one item, none, many, font scale 2) in tests only.

| Component | Empty | Loading | Error | Filled | Long content |
|---|---|---|---|---|---|
| Parking list | One sentence centred above "Add parking"; header "Parking" | Plain row skeletons without motion | "Could not load your parkings." with a Try again button | Rows grouped by month | Building name wraps up to 2 lines then ends with an ellipsis; row grows with text size |
| Building list sheet | "Type a name to add your first building." | Skeleton rows | Plain message with retry | Home row on top, buildings, filter box | Names wrap to 2 lines |
| Zone list sheet | "Add zone" row only | Skeleton rows | Plain message with retry | Zones then "Add zone" | Names wrap |
| Level dropdown | Placeholder text "Choose level" with visible label "Level" | n/a (local list) | Message beside the field | Selected value, A or B choice for 1 to 21 on one line (none, A, B share the width, 390 dp, normal text). The list has small group headings: Used here (only when used levels exist), Open air, Basement, Levels, Other | Other text up to 20 characters wraps |
| Lot field | Visible label "Lot number" | n/a | "Enter the lot number" beside the field with an error icon | Typed text | 20 characters fit; stacks below level at large text |
| Date row | Today | n/a | Message beside the date | Date with previous and next buttons; next disabled on today | Date text wraps below the buttons at large text |
| Save button | Enabled | Disabled with "Saving" while the write runs, blocks a second tap | Error message above the button | "Save" | Label wraps |
| Dialogs | n/a | n/a | n/a | Title, one sentence, two buttons of 48 dp, destructive button uses error colour | Text scrolls |

- Photo states are in section 5.2. Trends states are added in Part 3.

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

Three slots sit under the lot number and date on the add and edit screen, with a heading "Photos". Colours come only from `src/shared/theme/index.ts`; sizes are new theme tokens (`photoSlot` 96 dp, `photoRadius` = radiusSmall). Filled slots wrap onto a second row at large text or on 320 dp. Empty slots stack, one per row. Nothing has a fixed text height.

| State | What the user sees | Accessibility |
|---|---|---|
| Empty slot | An outlined slot (controlBorder, 1 dp) as wide as the form, with two buttons of at least 48 dp that read "Take photo" and "Choose photo". The buttons sit side by side and stack when the width or the text size needs it; the words wrap, nothing has a fixed height | Buttons are labelled "Take photo" and "Choose photo" with the slot number, for example "Take photo, slot 2" |
| Filled slot | The photo thumbnail (96 dp square, cover) and below it a "Remove" button (close icon, 48 dp target) | Thumbnail is a button labelled "Open photo 1 of 2"; remove is "Remove photo 1" |
| All 3 filled | No empty slot, no Take or Choose buttons | The note below still shows |
| Missing file (restored database, file removed) | The slot shows a plain surface with the word "Photo not available" and the Remove button. No error dialog | Label "Photo 1 not available" |
| Loading thumbnail | Plain surface of the same size, no motion | none |
| Camera permission refused | Under the slots: "Camera access is off. You can still choose a photo from your library." The "Choose photo" buttons keep working | Message has the alert role |
| Photo cannot be used (E_IMAGE) | "That photo could not be used. Please choose another." beside the slots, nothing is attached | Alert role |
| Fourth photo (E_PHOTO_LIMIT) | "A parking can hold up to 3 photos." When choosing several, only the free slots are filled and this message tells the rest was left out | Alert role |
| Gallery save refused or failed | The photo is attached and the message "Added here, but not saved to your gallery" shows once beside the slots | Status role, polite |
| Saving | Save is disabled with "Saving"; photo buttons are disabled while photos are processed | Disabled state announced |
| Note | One caption under the slots: "Kept in the app for 30 days. Photos you take are also saved to your gallery." | Plain text, textMuted |

- Viewer: a full-screen view opened from a filled slot. Background is `background`, the photo is shown whole (contain) with fixed size from the window, a "Close" button of 48 dp in the top corner inside the safe area, and the text "Photo 1 of 3". No zoom, no swiping and no sharing (nothing can leave the app). The Android back button closes it. Like every sheet it is covered by the app cover while the app is inactive (`useAppInactive`), because it is a modal window above `AppCover`.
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
