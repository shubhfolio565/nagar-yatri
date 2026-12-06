# Reading the boarding point

The two stop symbols answer different questions. A square bus sign opens a timetable stop. A ring lies on the selected pattern. Selecting either drops a pointed bus sign whose tip stays at that record's longitude and latitude. The timetable cannot establish which crossing is safe, where a station gate stands, or whether a bus is currently there.

![Original transit symbols at one and two times mobile display size](icons.svg)

## Implementation measurements

Numbers below are CSS pixels at their specified style zooms. They are authored dimensions from the two renderers. An angled or anti-aliased stroke, overlapping road segments and tile simplification can produce a different visible width. For matched Google observations and captures see the [evidence atlas](atlas.md) and the earlier [five-scale audit](../map-audit/colour-motion.md).

| Feature and scale | Reference or baseline evidence | Implemented geometry | Rider acceptance check |
|---|---|---|---|
| Selected line, city to detail | V13 had a single green stroke. A centered route had only 2.46:1 calculated contrast against the motorway fill. | Rounded line and joins. At map z8/11/14+, green interior 1.5/2.5/4 px, total white-cased stroke 3.5/4.5/6 px. Linear interpolation. Zero offset. | Follow a continuous green center with a 1 px white edge on each side at close zoom, including where the fill changes. |
| Stop on this pattern, z11.5+ | V13 drew a white dot; the network glyph could also be placed underneath the same record. | White ring center, 2 px green edge, 12 px outer diameter. Suppress the normal nearby glyph for the same ID; its English label remains eligible. Ring follows the timetable point, even off the route line. | One route ring per visible pattern stop position. Do not snap a stop onto the line or infer the opposite carriageway. |
| Other timetable stop, z14+ | V13 used a small provider sprite and two independent WebGL click handlers. | Original 18 × 18 rounded square, 2 px white edge, dark blue-gray fill. Front-facing bus with windshield, paired lamps and wheel feet. Both renderers choose the nearest visible stop center within 12 CSS px of a tap. | Tap between distinct opposite-side points; the nearer visible point wins. Exact coincidences still need disambiguation in the timetable list. |
| Selected stop, any selected scale | V13 used a transient popup. Dismissing it left no distinct selected symbol. | Original 24 × 30 px dark pointed sign. Tip at source point, body above; always drawn as a DOM overlay without symbol collision. The selected list row uses the same pin. | Select a stop, dismiss the popup and pan. The point stays marked. Switching to a route without a focused stop removes it. |
| Network label, z16+ | V13 used different label anchors between renderers. | 11 px, left aligned, offset about 10–11 px, white halo around the blue-gray text. WebGL uses Noto Sans Regular; Canvas uses the system sans-serif. | Check that the point remains visible beside a long English place name. Unselected names can lose collisions; selection exposes the name in details. |
| Fleet status | V13 used a brown label for the stale fixture; a color-blind rider had to interpret age. | Fresh synthetic position has a solid blue edge. Stale has a dashed brown edge and the word “Stale” beside last-seen age. Heading triangle rotates about its center. Unknown bearing uses a dot. | Enable the 500-D demo and compare both markers in grayscale. For an outage the map clears markers and the text says “Bus positions unavailable. Retrying automatically.” |
| Map key | The map title occupied a floating panel without explaining the symbols. | One tap opens “Map key”. A native disclosure supports Enter/Space. The same stop assets appear in the key. Rows explain direction, last report, zero reports and unavailable positions. | Read the explanations on a short viewport by scrolling inside the key; close it to resume exploring. |

## Color, typography and geometry

The new overlay uses route green `#116c59`, ring green `#126951`, white `#ffffff`, selected pin `#063f35`, timetable sign `#345464`, fresh `#245bd7`, stale `#795832`, and focus blue `#124b99`. The calculated stroke contrast on the map style's opaque arterial, park, and water fills is 3.26:1, 5.49:1, and 4.05:1. Green against its own white casing is 6.34:1. These calculations use relative luminance of the configured colors. Effective contrast can change with opacity and anti-aliasing. Vehicle type, age, ring shape, pin tip, and dash pattern remain available in grayscale.

The map retains neutral detailed land `#f7f7f7`, building fill/outline `#e7e9ed/#d9dde2`, hospital `#f7e6e8`, school `#f3eee1`, park `#d0f8e0` at 95%, wood `#b8e6ce` at 92%, close water `#8fdaed`, country boundaries `#888b85`, motorway `#8ba4bf`, and primary `#abbcce`. The earlier Google comparison measured close ground at RGB 247/247/247 and water at 143/218/237. That result describes the recorded Anjanapura crops.

| Close-scale road class | z18 interior / total | z20 interior / total | Edge each side at z20 | Center route at z20 |
|---|---:|---:|---:|---|
| Motorway | 22.5 / 23.5 | 90 / 92 | 1 | 42 px of interior each side |
| Trunk / primary | 20 / 21 | 80 / 82 | 1 | 37 px each side |
| Minor | 11.5 / 12.5 | 46 / 48 | 1 | 20 px each side |
| Service | 5.5 / 6.5 | 22 / 24 | 1 | 8 px each side |

The last column assumes the line follows the road center exactly. It is a calculation, not a field measurement of Central Silk Board. The actual junction may route along an offset shape, through a grade-separated intersection, or along a parallel carriageway. The renderer draws fills/buildings, tunnels, surface roads and rails, bridges over those roads, boundaries, then basemap labels. Network signs and labels sit above the basemap. The active route casing, core, direction chevrons and stop rings follow in order. The selected pin and popup sit above those layers. No lane count or safe crossing follows from layer order.

Pedestrian paths enter at z14, with a white dash/gap pattern of 1/0.7 stroke widths, width 1 px at z14 and 10 px at z20. These map lines show mapped paths. There is no calculated walking itinerary. One-way arrows on road data start at z16 and follow mapped one-way direction. They describe road traffic, independently of a route's timetable direction. A white 12 px chevron with a dark outline points along the selected timetable shape. Both renderers use the same coordinates and bearings. The first eligible chevron starts 30 m along the shape; spacing is 960 m at z13, 480 m at z14, 240 m at z15, 120 m at z16 and 60 m from z17. To establish direction, each shape endpoint must be within 75 m of its corresponding terminal stop in exactly one of the two possible orientations. Closed loops, ambiguous termini, unmatched endpoints and missing shapes omit chevrons. The stop list still gives the destination and next scheduled stop. The arrows describe scheduled travel only.

Both renderers use the same basemap style. Major road text uses Noto Sans Bold, minor streets Noto Sans Regular, interpolated from 10 px at z12 to 13 px at z19, color `#475c69`, white halo 1.35 px. Curved labels allow a 38° maximum angle. Separation interpolates from 250 px at z13 to 300 at z16 and 220 at z20. POIs use 11.5 px text and optional icons and labels, 0.8 em radial offset, and 2 px collision padding. Station text is 12 px. Mobile map-key text is 14 px. The summary's minimum hit area is 44 × 44 px; the detail list scrolls inside the available map height.

## Data and display decisions

| Feature | Fields and source | Scale, anchor and selection | Collision or fallback |
|---|---|---|---|
| Roads / flyover / tunnel / path | OpenFreeMap transportation geometry, class, brunnel and oneway | Surface and elevated lines follow mapped paths; enclosed treatment follows the tunnel classification. Widths vary by class and zoom. | Unclassified geometry receives only its available class style. Crossing order carries no assurance of passenger access. |
| Buildings / parks / water | Footprint, landcover, landuse, water polygons and names in vector tiles | Flat footprints z13+; address numbers z18+; park names z13+. Water and parks persist without names. | Place and road text compete for room above the fills. No invented building or park name. |
| Locality / neighborhood | Place features or bundled sourced extracts | Cities z3+, towns z6+, villages z9+, neighborhoods z10+. | Ranked by scale and collision. Unnamed features keep useful geometry. |
| Public amenities, landmarks and commerce | POI class/subclass, rank, licensed sprite match and usable English name | Rank tiers z13/14/15.5. Category-specific icons include parking, hospital, pharmacy, toilets, schools, worship and shops. | Known service icon can remain unnamed; other properly named destinations may be text only. Generic gate dots stay suppressed. Basemap POIs are contextual, with no invented details on tap. |
| Stations and interchanges | Transport POI and subclass | Station labels can enter from z10; subway uses railway_metro, light rail uses railway_light and rail uses railway. | Neighboring station types may compete for space. Transfer paths need sourced pedestrian connectivity. |
| Entrance, bay and platform | Need verified location, type and, for a numbered entry, identifier | Only source-supported geometry and English names can appear. The timetable has stop-level coordinates. | No automatic numbered bay, entrance, platform, boarding lane or crossing. Use destination and next stop as a cross-check. |
| Timetable stop | Stable stop ID, lon, lat and display name from bundled timetable | Map symbol z14+; name z16+; on-pattern ring z11.5+. Selected pin uses the identical longitude and latitude with a tip anchor. | Nearby symbols declutter. Focused sign has independent placement. Free-text search and stop list work at every zoom. |
| Timetable route and direction | Pattern, ordered stop IDs, headsign, shape bucket | Line z8+. Direction selector changes pattern. A selected stop's next scheduled stop follows that pattern's order. | Shape unavailable uses ordered stop points. This approximation cannot establish lane, bay, or actual path. |
| Vehicles and service | Same-origin synthetic feed, scope, assigned route, last fix, bearing | Opt-in only. Center-anchored vehicle, optional heading. Both travel directions can appear together. | Missing heading uses dot. Old fixes retain timestamp and stale word. Outage clears vehicle overlays; successful empty result reports a count of zero. |
| Current location, accuracy circle and multimodal transfers | Would require a user-approved fix and reported accuracy, or linked transit data | The rider can search named stops and routes. | No device location or purported transfer itinerary displayed. |

**Reproduction.** Open 500-D, toggle Demo fleet, and use Map key. A fresh/stale pair shows the destination-independent fleet state. Select a stop in either direction, dismiss its popup, pan away, and use the return control. At an opposite-side pair, open each ID and compare its destination/next stop and anchor. A repeatable cross-section must identify the timetable ID, map zoom, offset of the selected shape and actual source-road geometry. Visual similarity does not verify which pedestrian crossing is safe.

### Browser measurements · 6 December 2026

The release candidate passed the following checks in Chromium 156, with a 393 × 510 CSS-pixel touch viewport, Kannada browser preference and reduced motion. Separate sessions exercised MapLibre WebGL and the OpenLayers Canvas fallback. The expanded key summary measured 44 CSS pixels high in each. The actual selected pin measured 24 × 30 on both. In WebGL its reported longitude and latitude for Kempapura Hebbala (ORR) exactly equaled the timetable pair 77.60050, 13.04379. The original timetable image loaded, followed in the layer stack by route casing, route core and stop rings. Both renderers showed a dashed stale marker reading “Stale · Last seen 4 min ago”. A simulated successful empty snapshot produced zero markers and “0 demo buses on route 500-D (both directions).” No page exceptions occurred in this check.

## Place symbols

![Thirteen OpenFreeMap symbols at source pixel size and twice that size](places.png)

Open **Map key → Place symbols** to match a bus facility, railway, metro, light rail, parking, hospital, pharmacy, toilet, park, school, place of worship, monument or shop to its English meaning. These are contextual basemap features. The selected timetable stop has its own pointed sign. The on-map key reads the same versioned sprite as the basemap; the text still displays if the provider image is unavailable. Most POI cells are 21 × 21 source pixels; the bus, railway and parking cells are 19 × 19. Transparent padding is included. [OpenFreeMap sprite](https://tiles.openfreemap.org/sprites/ofm_f384/ofm.png)
