# English display names and source coverage

The v13 timetable passed its names straight through to search, popups, the route list and accessible vehicle labels. All records in the shipped timetable have usable source spellings. The exposure was most apparent with a future import, malformed share link or mixed-script feed response. V13's tile rule tested case conversion, which cannot identify a mixed-script English tag such as “Central ಬೆಂಗಳೂರು”.

| Surface | Source and precedence | Unusable or absent name | Anchor and identity |
|---|---|---|---|
| Nearby stop, selected stop, popup, search, ordered list | GTFS stop_name in stops.json, retained as a source proper name when displayable | Bus stop | GTFS stop ID and original longitude/latitude, including separate records with identical names |
| Route result, selector, list, share | GTFS route_short_name and trip_headsign, with terminal stop fallback at import | Unnamed route / Destination unavailable | Raw route ID, shape ID, headsign and ordered stop IDs remain available, including for older links |
| Demo marker text, title and accessible name | Source route identifier and supplied direction, guarded separately | Route unknown / Direction unknown | Vehicle ID and supplied position. Name changes do not infer bearing or travel direction |
| Vector names, including water, terminals, streets and localities | Eligible English name tag, then provider Latin proper-name field, then source name corroborated by its matching English compatibility field | No text. An eligible category icon or geometry can still draw | Provider tile geometry, class, rank, zoom window and collision order |
| Address, road shield | Provided house number or reference, checked separately from the place name | No number or reference label | Source address point or road. Existing shield prefix and local-road suffix rules remain |
| Regional suburb/state | Checked-in GeoNames/ISO extract, 1,756 locality records and 36 state/code anchors with Latin display strings | Existing regional geometry | Fixed source positions |

The display layer checks the script after choosing a candidate. Latin letters with diacritics are eligible. It never constructs a translation by removing local characters. A raw Latin string alone from an arbitrary tile field is insufficient to establish an English translation. Source transliterations identify proper names. A malformed tagged name can fall back to a suitable provider spelling. Extremely long tile labels (over 96 characters) keep their symbol or geometry. Timetable names have no such length limit. The public data files retain their source spellings. OpenLayers calculates dedicated display properties on each decoded vector feature. MapLibre checks the same source fields in its symbol expression.

## Coverage on 6 December 2026

| Dataset | Verified source spelling or category |
|---|---|
| 10,165 timetable stop records | 10,165 displayable, 5,266 distinct stop names, zero missing or local-only. “Central Silk Board” names nine separate records |
| 9,350 patterns | All 9,350 route labels and 9,350 headsigns displayable. Includes 5,211 distinct route labels and 1,667 distinct headsigns. The compact feed supplies no separate language or transliteration field |
| Central Silk Board OpenFreeMap tile, z14 x11724 y7599, 22 November snapshot | 1,949 POI/place/named-transportation/water and waterway features including tile buffers. 66 had a usable explicit English tag, 1,427 used the provider's Latin spelling identical to the source name, zero required a distinct provider transliteration, six had a name without a usable spelling and 450 had no name. Another 558 house-number features were outside the name denominator |

These are available field counts, before scale thresholds and collision placement. They do not measure the accuracy of a translation or the number of labels a rider sees. No trustworthy transliteration field or translations table is present in the compact GTFS export. A local-only future stop therefore keeps its coordinate and English category.

## Anjanapura trace and tests

GTFS stop ID `02iHgXGQ` supplies `["Anjanapura RTO Office",77.56304,12.86477]`. The timetable adapter retains that spelling. Searching “Anjanapura RTO Office” displays its stop result. Selecting it addresses the pin and popup by this ID and lists the serving 215-B patterns. The route list resolves the same ID against the same display table. A fresh session at `?stop=02iHgXGQ` restores that name and coordinate. Changing a display label never alters the point.

Run `node --test tests/names.test.mjs` for script handling, tagged English, missing and local-only names, corroborated proper names, transliteration, duplicated stops, route-code identity, both style paths and the full compact timetable. Chromium with a Kannada browser preference opened the Anjanapura stop link on WebGL and forced Canvas with its English stop name. The rider journey suite also covers the stop result, 215-B direction change and fresh-session restore. Device emulation uses the browser's language preference; the app retains its English document language.

### Renderer verification and cost

On the local release candidate, the compiled WebGL town-label expression returned the six expected values for tagged English, a mixed-script tag with a valid diacritic-bearing transliteration, a corroborated source proper name, local-only English and Latin tags, and a feature with no names. The Kannada-preference Anjanapura smoke checks passed on both engines.

To isolate text-expression cost, evaluate the v13 and candidate POI text expressions against each of the 1,949 Silk Board features above in the same Chromium process. Discard the first round and repeat five times. The median for a complete pass was 2.1 ms in v13 and 25.5 ms with full script checking. This times all records irrespective of visibility or zoom. In one 393 × 851 CSS-pixel reduced-motion stop-link trial per build under concurrent QA load, WebGL marked the map ready in 2.16 s for v13 and 4.25 s for the candidate. Forced Canvas marked it ready in 1.98 s and 1.70 s respectively. These samples include network, initialization and other application changes. They cannot isolate an end-user frame-rate change. Canvas calculates names once per decoded feature to avoid repeated script checks during styling.
