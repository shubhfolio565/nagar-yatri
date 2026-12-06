# Anjanapura markers and India-wide consistency · 6 December 2026

The six brown dots on Anjanapura 60 Feet Road near TS Convention Hall represented unnamed gates in the OpenStreetMap-derived tile. The old style substituted the brown `circle_11` sprite for any POI without a matching icon. The source window contained seven distinct gate points. Six were visible after symbol placement. The renderer's POI query and a before-and-after capture confirmed the diagnosis. The new view retains the park, parking, hall and road name.

![Anjanapura 60 Feet Road at the same centre and scale before and after the cleanup](anjanapura-markers.jpg)

The repeatable centre is 12.87300, 77.56426 at Google zoom 18 (MapLibre 17). The comparison used a 600 × 460 pixel crop of the public WebGL app with the production or revised style. Google showed one road name and no generic gate symbols there. Nagar Yatri changed from two road names and six brown dots to one road name and zero brown dots. Google also names the park and additional businesses in this crop. The available open-map records differ. [Google reference](https://www.google.com/maps/@12.873,77.56426,18z?hl=en&gl=in)

Public Site **v7** published at 07:38 IST on 6 December from `5ec668d`. The public style and fallback bus pictogram matched their GitHub files byte-for-byte. The release check returned zero gate symbols at the screenshot location and retained TS Convention Hall. [Application commit](https://github.com/shubhfolio565/nagar-yatri/commit/5ec668d81f622d5b80851eeeba26700e2143b349) · [Live Site](https://nagar-yatri.beigemotor3.chatgpt.site)

## Shared rules

- Recognizable category icons mark everyday destinations and useful unnamed services. Named destinations without a suitable pictogram can appear as text. Omit generic dots, unnamed gates and low-value fixture marks such as bollards and waste baskets. A named gate can still serve as a wayfinding label.
- Ordinary bus stops become eligible at street scale. Stations and terminals can appear earlier. Metro, tram and conventional rail use distinct verified sprites. The nearby timetable stop on the Canvas renderer uses the same bus pictogram as WebGL, extracted from the existing OpenFreeMap sprite sheet. [Sprite catalogue](https://tiles.openfreemap.org/sprites/ofm_f384/ofm.json)
- Road names repeat at wider intervals. Stop popups dismiss when the map zooms out below the nearby-stop layer. Selecting a stop preserves a close view and takes precedence over a route shape that finishes loading later.
- One shared style governs the whole map. For a given category and zoom, the rule is the same everywhere. Availability depends on source coverage, English names and collision placement. The Bengaluru GTFS route explorer remains city-specific.

## Verification

The test evaluated the published tile schema's POI records from one z14 tile per location against the revised filters at MapLibre zoom 18. It checked 18,673 records across 21 locations. Of these, 13,632 qualified for verified category icons, 723 qualified for text only, and 4,318 were filtered out. No eligible record selected a generic brown dot or a missing sprite. These totals precede on-screen collisions.

The sample covered Anjanapura, Majestic, Mumbai, Delhi, Chennai, Kolkata, Hyderabad, Ahmedabad, Jaipur, Indore, Bhubaneswar, Guwahati, Shillong, Kohima, Srinagar, Leh, Kochi, Panaji, Port Blair, Maddur and Hampi. Browser checks compared seven of those locations, including Maddur and Guwahati. One rule set applies in other Indian locations too. Source coverage and the resulting screen density vary.

The five matched mobile zooms around Anjanapura RTO Office (10, 13, 16, 18 and 21) scored **20/30, or 66.7%, both before and after**. Geometry, label hierarchy and contrast earned 2, 1 and 1 respectively at each scale. This qualitative score describes one fixed mobile sample. The gate correction is visible in a different location. At RTO z21 the full phone map showed two complete copies of 3rd Main Road, down from three. A name could fall partly outside the crop, and some Google cross-street and landmark labels remain absent.

WebGL and emulated mobile Canvas both kept the selected Anjanapura RTO Office centred when a delayed route-shape request completed, dismissed its popup at city scale, and passed direction and Demo-marker checks. Both 500-D timetable directions have 36 stops.
