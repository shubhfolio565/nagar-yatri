# Google Maps rider interactions · Bengaluru

The live reference sessions used signed-out Chromium, English (India), a north-up map, DPR 1, and touch emulation for portrait views. Measurements below use visible DOM bounds in CSS pixels. Reported font values are the browser's computed stack; canvas text does not expose a corresponding computed font. Times and duration estimates in Google’s cards describe the particular lookup.

## Central Silk Board to Hebbal

On 6 December at 13:48 IST the transit directions view at 1280 × 830 offered six journey cards. The expanded card included the boarding location (“2:00 PM from Central Silk Board”), a time range, the bus alternatives and four minutes of walking. The reverse-origin-and-destination button was 56 × 60 px. Transit mode occupied 48 × 52 px, Details 68 × 48 px, and Copy link 108 × 48 px. The collapse handle was 23 × 48 px at x=496. These are measured control bounds, independent of the size of the glyph inside each control. The direction-mode computed stack started with Roboto, with a 16 px font. Google resolved the requested endpoints as Silk Board Bus Stand and Hebbal BMTC Bus Stop. An itinerary between those places can involve a transfer; selecting the two endpoints alone does not identify the 500-D timetable pattern.

In Nagar Yatri the direction selector and selected-stop text provide the destination, position in the ordered timetable and next scheduled stop. The site's static patterns contain no measured walk times, safe-crossing paths or verified bay assignments. A change of journey direction needs a pattern-specific stop ID. The side-by-side [500-D section](boarding.md) traces the two directions through actual bundled records.

[Open the reference directions](https://www.google.com/maps/dir/?api=1&origin=Central+Silk+Board+Bus+Station%2C+Bengaluru&destination=Hebbala+Bus+Stop%2C+Bengaluru&travelmode=transit&hl=en)

## Compact controls

At Central Silk Board in the 393 × 851 portrait reference, the top row had separate Menu (56 × 52), Search (48 × 52) and Directions (54 × 48) buttons. The 95 × 24 text field used a 15 px computed font starting with Google Sans Text. Responsive Nagar Yatri uses its own layout with a minimum 44 px result row, a stop pin, and an explicit Show stop action. [Nagar Yatri touch comparison](interactions.md)

[Open the reference location](https://www.google.com/maps/@12.91803,77.62355,17z?hl=en&gl=in)
