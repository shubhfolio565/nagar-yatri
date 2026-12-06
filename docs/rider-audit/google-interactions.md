# Google Maps rider interactions · Bengaluru

The live reference sessions used signed-out Chromium, English (India), a north-up map, DPR 1, and touch emulation for portrait views. Measurements below use visible DOM bounds in CSS pixels. Reported font values are the browser's computed stack; canvas text does not expose a corresponding computed font. Times and duration estimates in Google’s cards describe the particular lookup.

## Central Silk Board to Hebbal

On 6 December at 13:48 IST the transit directions view at 1280 × 830 offered six journey cards. The expanded card included the boarding location (“2:00 PM from Central Silk Board”), a time range, the bus alternatives and four minutes of walking. The reverse-origin-and-destination button was 56 × 60 px. Transit mode occupied 48 × 52 px, Details 68 × 48 px, and Copy link 108 × 48 px. The collapse handle was 23 × 48 px at x=496. These are measured control bounds, independent of the size of the glyph inside each control. The direction-mode computed stack started with Roboto, with a 16 px font. Google resolved the requested endpoints as Silk Board Bus Stand and Hebbal BMTC Bus Stop. An itinerary between those places can involve a transfer; selecting the two endpoints alone does not identify the 500-D timetable pattern.

In Nagar Yatri the direction selector and selected-stop text provide the destination, position in the ordered timetable and next scheduled stop. The site's static patterns contain no measured walk times, safe-crossing paths or verified bay assignments. A change of journey direction needs a pattern-specific stop ID. The side-by-side [500-D section](boarding.md) traces the two directions through actual bundled records.

[Open the reference directions](https://www.google.com/maps/dir/?api=1&origin=Central+Silk+Board+Bus+Station%2C+Bengaluru&destination=Hebbala+Bus+Stop%2C+Bengaluru&travelmode=transit&hl=en)

## Compact controls

At Central Silk Board in the 393 × 851 portrait reference, the top row had separate Menu (56 × 52), Search (48 × 52) and Directions (54 × 48) buttons. The 95 × 24 text field used a 15 px computed font starting with Google Sans Text. Responsive Nagar Yatri uses its own layout with a minimum 44 px result row, a stop pin, and an explicit Show stop action. [Nagar Yatri touch comparison](interactions.md)

[Open the reference location](https://www.google.com/maps/@12.91803,77.62355,17z?hl=en&gl=in)

The evening repeat at 20:55 IST reached the detailed journey in one Details action. It separated a 180 m walking instruction from two bus legs. Each leg had a scheduled time, a direction label and an expandable stop count (7 and 17). The detail panel exposed Back, Share directions, Print and toggle controls; the measured Back control was 24 × 24 px. This reinforces the choice of a larger explicit Back action for Nagar Yatri's touch layout. Journey timings and walking paths are provider estimates, specific to that observation.

![Reference desktop transit alternatives and expanded journey at the same viewport](google-directions.jpg)

## Anjanapura search and ambiguity

With “Anjanapura RTO Office” entered at 393 × 851, the first three suggestions included two transit records with that exact title and the Regional Transport Office between them. The fuller address differed between the stop records. With the query unchanged, reducing height to 510 px moved the category-chip row from y=302 to y=200. The height change simulated keyboard occupancy. Pressing Enter on the query resolved to a Department of Transportation place. Explicitly choosing the first transit suggestion opened the *Bus stop* detail, with Directions, Save, Nearby, Send to phone and Share. Both the office detail and stop detail included Kannada alongside English. This directly supports keeping the category and serving direction beside same-name search results, and resolving the chosen ID through every view. No legible route number appeared in the first viewport of the selected stop detail.

At 393 × 851, changing only the emulated system color preference from light to dark retained a light reference map. At CSS (180,460) both captures sampled RGB (214,224,233); the median absolute per-channel difference between equal-sized screenshots was zero. This is a signed-out website observation. An explicitly selected Google dark basemap was unavailable in this test. Nagar Yatri supports the light basemap in both renderers. Neither the compact reference nor the Nagar Yatri keyboard test used a physical Android IME.

![Matched light and dark preferences at Central Silk Board, reduced-height search and selected bus stop](google-portrait.jpg)

## Transit layer, place search and explanations

At 20:57 IST the reference was centered at 12.91803° N, 77.62355° E, zoom 17 (100 m scale bar), 1280 × 830. Hovering Layers exposed a Transit tile at x=316, y=741, 48 × 63 px. Clicking that tile kept center, orientation and scale, set the Transit control's accessible checked state to true, and revealed “Transit” and “Click on stations for more information.” The selected basemap remained Default. A separate transit category button at the top (88 × 48 px) invoked a nearby station search. Results explicitly differentiated Silk Board Bus Stand (Bus stop) from Central Silk Board (Metro station), with a Directions action on each. A layer toggle and a place search are distinct actions even when they share the visible word “Transit.”

The release’s Map key opens with one action and pairs each drawn timetable or fleet symbol with its English meaning. Timetable selection exposes the available route and stop detail without suggesting access to platform layouts or a live fleet.

![Unchanged center before and after enabling Google's verified Transit layer](google-transit.jpg)

[Open the tested transit layer](https://www.google.com/maps/@12.91803,77.62355,17z/data=!5m1!1e2?hl=en)
