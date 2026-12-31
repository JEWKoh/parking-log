# Chope: the story of the Parking Log icon

<img src="../assets/icon.png" width="180" alt="Parking Log icon: a navy car printed on a yellow tissue pack, with a white tissue sticking out, on a blue background">

> In Singapore, a pack of tissues on a table means one thing: this seat is taken.

## The idea

To "chope" is to save a spot. The word is Singlish, and the tool is a pocket tissue pack. Leave one on a hawker centre table, go and queue for your food, and most people will understand that the seat is yours.

Parking Log does the same job for your car. You leave a small marker (building, level, lot number), walk away, and your spot is still yours to find when you come back.

So the icon is a tissue pack, and the pack has a car on it.

Please do not chope a real parking lot with tissue paper. The app only remembers where you parked. It cannot reserve anything.

## How to read it

| You see | It stands for |
| --- | --- |
| Tissue pack | A saved spot |
| Car | Parking |
| Tissue sticking out | An opened pack, in everyday use |
| Slight tilt | A pack just dropped on the table by someone in a hurry to queue |

People who know the word get the joke. Everyone else still sees a car.

## Form

- One object, drawn with a few flat shapes. No letters and no gradients.
- The zigzag ends and the slit in the front make it a soft pocket pack, not a tissue box.
- The car is large and plain, so it can still be read at 32 pixels.
- The pack is tilted by 8 degrees. The background stays still, so the pack is what moves.

## Colour

| Colour | Value | Why |
| --- | --- | --- |
| Blue | `#2563EB` | The main colour of the app |
| Yellow | `#FFC233` | A cheerful plastic wrapper that stands out from the blue |
| Amber | `#E29A0B` | The folds and the slit in the wrapper |
| White | `#FFFFFF` | The tissue |
| Navy | `#0B1F4D` | The car |

Contrast between yellow and blue is 3.2:1, and between the car and the pack 9.9:1. The target for graphics is at least 3:1. Yellow is used in the icon and the splash screen only, not in the app.

## One icon, several outfits

| iPhone, light | iPhone, dark | iPhone, tinted |
| --- | --- | --- |
| <img src="../assets/icon.png" width="120" alt="Icon on blue"> | <img src="../assets/icon-dark.png" width="120" alt="Icon on navy"> | <img src="../assets/icon-tinted.png" width="120" alt="Icon in grey on black"> |

On Android the pack and the background are separate layers, and a one-colour version follows the phone's theme. The drawing stays inside the area that Android never cuts off.

## Left out on purpose

- **The letter P.** It is already the sign for parking everywhere, so it says nothing about this app.
- **A map pin.** The app does not use your location.
- **Yellow parking lines.** Yellow lots have their own meaning in Singapore car parks.

## Files

The drawing is code. `node scripts/make-icons.mjs` creates every image in `assets`. It also writes the store icons from the same art (`icon.png`: nothing is redrawn or recoloured): `store/icons/play-512.png` (Google Play, 512 by 512) and `store/icons/appstore-1024.png` (App Store, 1024 by 1024, RGB with no alpha channel). The Play feature graphic (1024 by 500) is not made: it would need a new drawing.

## Sources

- [Visit Singapore: foodie culture and choping](https://www.visitsingapore.com/editorials/foodie-culture/)
- [Apple: app icons](https://developer.apple.com/design/human-interface-guidelines/app-icons)
- [Android: adaptive icons](https://developer.android.com/develop/ui/views/launch/icon_design_adaptive)
