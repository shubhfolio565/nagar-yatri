# Nagar Yatri map audit · 5 December 2026

This comparison covers the flat, English Bengaluru bus explorer on its existing public Site. The reference is Google Maps in English with the India region setting and the default street map. Map labels on the Google reference sometimes also include a local script. Nagar Yatri uses OpenFreeMap/OpenStreetMap and its existing GTFS timetable. Only Nagar Yatri's own images are included here.

The 5 December audit covered **version 6**, application commit **c656d0b**. Sites recorded a successful publication at 17:46 IST on 5 December. On 6 December the published style matched the commit byte-for-byte and passed MapLibre validation. On both the WebGL desktop and Canvas phone-sized browser, the public Site switched between both 36-stop directions of 500-D, displayed and removed the Demo marker, and returned route 215-B when searching for Anjanapura RTO Office. [Live Site](https://nagar-yatri.beigemotor3.chatgpt.site) · [Application commit](https://github.com/shubhfolio565/nagar-yatri/commit/c656d0bf19fe6cdf0ae78704bfe47a3a80c76784)

**Final visual score: 66.7% (20/30) on five matched mobile views at Anjanapura RTO Office.** The reconstructed pre-change style scored 56.7% (17/30). Each view earned up to two points apiece for geometry, label hierarchy and contrast. Zoom 16 and closer accounted for all three additional points. The assessment covers a specific place, viewport and selection. The phone checks used an emulated browser.

| Equivalent zoom | Original style | Public v6 | What still differs in the final mobile view |
|---|---:|---:|---|
| 10 · city | 4/6 | 4/6 | Bengaluru's name has less prominence and fewer highway shields are visible. |
| 13 · neighbourhood | 4/6 | 4/6 | Transit labels draw more attention than neighbourhoods and shopping destinations. |
| 16 · street | 3/6 | 4/6 | The street grid, lake and blocks line up. Fewer minor roads and landmarks have legible names. |
| 18 · buildings | 3/6 | 4/6 | The junction and footprints are recognizable. Streets are lighter and there are fewer cross-street labels and stop symbols. |
| 21 · junction | 3/6 | 4/6 | The road width is closer. “3rd Main Road” repeats more tightly and the reference bus badge is more prominent. |
| **All five views** | **17/30 · 56.7%** | **20/30 · 66.7%** | **+10 percentage points** for the full sequence of style changes. |

The final review used the same coordinates, scales and saved mobile reference views. Geometry scored 2/2 at each scale, and label hierarchy and contrast scored 1/2 each. Nagar Yatri intentionally uses English labels. The Google reference sometimes also shows a local script. The app's selected-stop popup obscures part of the crop, and the map occupies less of the phone screen than Google's. Treat differences of one rubric point as approximate. Separate desktop and historical scores are recorded below.

## Marker cleanup · 6 December

The follow-up traces the six brown dots on Anjanapura 60 Feet Road to unnamed gates and checks the shared POI rules across India. [Before-and-after image, nationwide checks and visual score](marker-cleanup.md)

## Where the maps differ as you zoom

The repeatable location is the Anjanapura RTO Office timetable stop at **12.86477, 77.56304**. On Nagar Yatri, search for the stop, select its result and use the zoom buttons. Before the change, a 1200 × 777 desktop and a 390 × 844 phone-sized browser without WebGL showed the route list but an empty map. A browser with functioning WebGL could display the previous release.

The following desktop observations were recorded on the Canvas renderer during the v4–v5 rollout. Version 6 results appear below. The comparison used the central 320 × 220 CSS pixels of each map at matching physical scale. The larger desktop window was 1200 × 777. Count a fully legible distinct name once even when repeated or shown in two scripts. The examples count the feature category named in that row, not every glyph. On Google at this location zoom 21 was the last enabled zoom. The application can zoom in another two steps using the same source geometry.

| Reference zoom | Ground scale in m/CSS px | What the desktop comparison showed |
|---|---:|---|
| [10 · city](https://www.google.com/maps/@12.86477,77.56304,10z?hl=en&gl=in) | 149 | Google showed six legible localities and two highway shields in the sample. Nagar Yatri showed five localities and zero shields in that crop. |
| [13 · neighbourhood](https://www.google.com/maps/@12.86477,77.56304,13z?hl=en&gl=in) | 18.6 | Both named the Anjanapura area. Google surfaced two named shopping destinations. Nagar Yatri surfaced zero named shopping destinations in the crop. |
| [16 · street](https://www.google.com/maps/@12.86477,77.56304,16z?hl=en&gl=in) | 2.33 | Both drew the lake and street grid. Google had three fully legible distinct street names. Nagar Yatri showed Sasive and three tree symbols, with zero complete street names in the comparison crop. |
| [18 · buildings](https://www.google.com/maps/@12.86477,77.56304,18z?hl=en&gl=in) | 0.582 | Google showed three complete street names, two bus badges, The Tamarind Tree and individual footprints. Nagar Yatri showed fewer footprints and the selected stop, with zero complete street names in the crop. |
| [21 · junction](https://www.google.com/maps/@12.86477,77.56304,21z?hl=en&gl=in) | 0.073 | Google retained 3rd Main Road and one bus badge. Nagar Yatri retained the stop. The complete road name was missing from the crop. A reference street occupied roughly 50 pixels. Version 5 increased close-zoom road widths. |

Google/OpenLayers use a 256-pixel world at zoom zero; MapLibre uses 512. Subtract one from the reference zoom in this table to reproduce the scale in MapLibre. A smaller visible area at close zoom can have fewer labels even though more classes are eligible. Features must have suitable source data, pass layer filters and find space after symbol collisions.

### How many marks the live map returns

On 6 December, the v6 desktop WebGL renderer was queried inside the central 320 × 220 pixels after selecting the RTO stop and turning the Demo marker off. The counts below are symbol features returned by MapLibre. A feature may draw an icon, text or both. These counts exclude HTML popups, route lines, polygons and street geometry. The source inventory below separately counts records in whole tiles.

| Equivalent zoom | Places | Road names or shields | Basemap transit | Other POIs | Timetable stops | Total |
|---|---:|---:|---:|---:|---:|---:|
| 10 | 8 | 1 | 0 | 0 | 0 | 9 |
| 13 | 4 | 0 | 4 | 0 | 0 | 8 |
| 16 | 0 | 0 | 0 | 11 | 1 | 12 |
| 18 | 0 | 1 | 0 | 2 | 1 | 4 |
| 21 | 0 | 1 | 0 | 0 | 1 | 2 |

At the tightest reference scale the live WebGL crop returned one major-road label and one timetable stop. A query hit can include text that crosses the crop boundary. The manual counts above required a complete readable name.

## Other locations

| Sample | Observed reference details |
|---|---|
| Majestic, Bengaluru · z18 | Curved bus bays, footprints, one-way arrows, bus/rail symbols and road labels. Nagar Yatri also showed the terminal layout, Gubbi Thotadappa Road, platform names and the KSR station. Repeated long stop names competed for space. |
| 500-D corridor · z13 | The reference identified HSR Layout, Bellandur and Marathahalli, with arterial shields, lakes and selected POIs. Nagar Yatri overlays the selected route and scheduled stops. |
| Chennai · z10 | Coastline, regional roads, satellite towns and bilingual Chennai and Avadi labels. |
| Mumbai CSMT · z16 | Station, rail yard, bus icons and Indira Dock. |
| Hyderabad · z13 | English and Telugu district and arterial labels. |
| Maddur · z16 | NH275, Maddur Main Road, Nagarakere Road, bus and temple labels. |
| London · z16 | Thames, Trafalgar Square, rail and Underground symbols. |
| World · z3 (requested z2) | Country borders, names, terrain and ocean. |

## Data and style coverage

The 22 November OpenFreeMap snapshot advertised 16 vector source layers. The revised style references all 16. Coverage within a layer varies by feature and zoom. The sprite index had 264 entries including size variants.

| Source layers | How the revised map uses them |
|---|---|
| transportation, transportation_name | Roads, paths, bridges, tunnels, rail, arrows, names and shields. Colours distinguish motorway, arterial and local streets. Width grows with zoom. |
| landcover, landuse, park | Woodland, grass, parks, pitches, residential and institutional areas. Named parks have a separate label rule. |
| water, water_name, waterway | Water polygons, streams, rivers and available names. |
| building, housenumber | Flat footprints from MapLibre zoom 13 through close zoom. Address numbers become eligible at 18 when supplied. The old footprint layer stopped at 14. |
| poi, aerodrome_label, aeroway | Ranked POIs, transit icons, airports, runways. POI thresholds are 13/14/15.5 by rank. A subclass icon falls back to its class, then a neutral symbol when neither exists. |
| boundary, place, mountain_peak | Borders, settlements and named peaks. Country and city labels have different zoom and rank rules. |
| Bengaluru timetable overlay | 9,350 patterns, 5,211 route names, 10,165 stop records. Nearby symbols from MapLibre zoom 14, names from 16. Selected-route stops and the optional Demo marker are independent. |

One buffered source tile at z14 per point was decoded before styling. A tile may contain multipolygon features. Counts describe records available to the renderer, not unique businesses, houses or visible marks.

| Point used for tile lookup (lat, lon) | POI records | Explicit name:en | No class/subclass sprite | Building records | Address records |
|---|---:|---:|---:|---:|---:|
| Anjanapura 12.86477, 77.56304 | 482 | 38 | 176 | 11 | 15 |
| Majestic 12.977, 77.572 | 2,389 | 225 | 720 | 36 | 117 |
| Silk Board 12.916, 77.625 | 1,624 | 60 | 443 | 28 | 558 |
| Delhi 28.6328, 77.2167 | 2,293 | 149 | 416 | 40 | 136 |
| Mumbai 18.939, 72.835 | 1,570 | 210 | 493 | 28 | 80 |
| Near Nanjangud 12.075, 76.673 | 1 | 0 | 0 | 1 | 0 |
| London 51.508, −0.1246 | 5,070 | 557 | 1,796 | 522 | 329 |

Use explicit English and compatible supplied proper names. Proper names can be transliterations. A source tagged as English can itself contain another script; one Delhi restaurant had exactly this issue and supplied a Latin counterpart. Labels cannot fill an absent name or a missing building. The geographic fixes apply globally; the timetable covers Bengaluru. [Tile metadata](https://tiles.openfreemap.org/planet) · [Sprite catalogue](https://tiles.openfreemap.org/sprites/ofm_f384/ofm.json)

## Verification and scope

The scoring rubric was fixed before edits. Score each comparable dimension 0 (absent or materially different), 1 (partial), or 2 (comparable). The visual score uses geometry/coverage, label hierarchy and contrast, weighted equally, across five matched views. A separate end-to-end score also includes route search and responsive controls. Neither measures citywide data completeness. Dense-city, small-town and international samples check portability; they are not extrapolated into the percentage.

| Equivalent zoom | Version 4 visual match | Version 5 visual match |
|---|---:|---:|
| 10 | 4/6 · 67% | 4/6 · 67% |
| 13 | 4/6 · 67% | 4/6 · 67% |
| 16 | 4/6 · 67% | 4/6 · 67% |
| 18 | 3/6 · 50% | 3/6 · 50% |
| 21 | 3/6 · 50% | 4/6 · 67% |
| **Overall** | **18/30 · 60.0%** | **19/30 · 63.3%** |

An independent mobile **style-only baseline** reconstructed version 3 on the same functional Canvas renderer used for the new style. The side-by-side image below uses the final v6 captures for the right-hand column. The actual v3 release had no such fallback. Scoring five 320 × 160 CSS-pixel crops against matched Google mobile views gave v3 **17/30 (56.7%)** and v5 **19/30 (63.3%)**. V3 scored 4, 4, 3, 3 and 3 out of 6 in ascending zoom order. V5 scored 4, 4, 4, 3 and 4. At z16, the new version draws footprints; at z21 the street takes up a similar portion of the viewport. The stop popup obscured part of some baseline crops. The scoring uses coarse expert judgement rather than a pixel-level comparison.

![The earlier and revised Nagar Yatri styles rendered at matching mobile scales](style-comparison.jpg)

The extra point at z21 reflects the proportions of the road junction and adjoining footprints. The five v5 desktop views cover all five planned scales for **one** Bengaluru location. Confidence in the direction of the rendering and width changes is high; confidence in generalizing this percentage to other locations is low. The pre-change live Site showed an empty map in the non-WebGL browser (initial visual score 0/6). There was no functioning zoom control for a live five-scale baseline on that device. The end-to-end rubric improved from 3/10 to 8/10 on the same browser, including the controls, route list and direction search.

At the RTO stop, the underlying z14 tile contains two nearby named segments for 3rd Main Road. The closest point on the named tertiary line is about 5 metres from the stop; another named minor segment is about 40 metres away. Both supply compatible English names. This locates the earlier desktop gap in label placement or spacing. Version 6 reduces the spacing between road names at close zoom. The complete name appears on the phone map at close zoom. Version 6 also maps the rail and railway POI classes to the supplied railway sprite.

### Mobile and cross-city checks

Mobile emulation used a 390 × 844 touch viewport at device scale 1. At the same Anjanapura coordinates, the final Canvas map showed the main street geometry, lake, green areas and the selected bus stop. Google included more named cross streets, a charger, bus badges and The Tamarind Tree. At z21 the released street has comparable visual prominence, while Google still labels it 3rd Main Road. Desktop and mobile matched the main shape of the junction. Symbol placement varied with viewport, renderer and selection. These are browser-emulated phone checks.

![Nagar Yatri at five zoom levels around Anjanapura RTO Office, plus Majestic](mobile-zoom.jpg)

Mobile samples used Majestic (12.977, 77.572, z18), Outer Ring Road (12.935, 77.687, z13), Mumbai (18.939, 72.835, z16), Maddur (12.583, 77.044, z16), Chennai (13.0827, 80.2707, z10) and London (51.508, −0.125, z16). At Bellandur, the lake and 500-D overlay are easy to find; Google puts more emphasis on NH44 and Kadubeesanahalli. Both Mumbai views located the rail terminus, but Nagar Yatri displayed fewer transit marks in the centre crop. The Maddur street grid was legible while the named temple on Google had no corresponding label in the crop. In London, Nagar Yatri labelled Charing Cross Station while Google emphasized the Underground and nearby streets. Both Chennai maps showed the coast and city name.

### Next checks

1. Trace missing cross-street names through the source tile, zoom filters and collisions, checking each segment around 3rd Main Road. Verify reusable names independently before adding them.
2. De-duplicate overlapping platform and stop labels at Majestic while preserving direction, platform names and tap targets.
3. Repeat the same coordinate, scale, language, selection and crop when tile snapshots change. Keep rendered counts distinct from available records. Include low-end physical Android and iOS devices in the next check.
