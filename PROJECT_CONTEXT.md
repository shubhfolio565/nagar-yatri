# Nagar Yatri — shared project handoff

Updated 8 December 2026 (IST). This is an edited project history for contributors starting a fresh Codex chat. Check the current repository and deployed version before acting on this snapshot.

## Live map tile warning · 8 December 2026

Codex traced the v31 startup warning to MapLibre’s rejection of the circle-radius expression on the focused bus stop layer. A desktop reproduction loaded 9,543 basemap features while emitting a style validation error without a failed tile request. The Canvas fallback opened cleanly. The correction puts zoom interpolation at the outer level and preserves the intended terminal and intermediate stop sizes. The WebGL notice now distinguishes failed basemap requests from other renderer diagnostics, retries an affected tile once and clears the warning after recovery. The floating layout and the layout stylesheet are unchanged. Recheck with `tests/tile_warning.py` and `tests/bus_focus.py` after changes to map styles or error handling.

## Google Maps UI correction · 8 December 2026

The owner confirmed that Google Maps is the reference for the interface as well as the basemap. Future edits should retain the earlier floating layout, the live Bengaluru fleet at the root URL and direct links to individual stops and routes. The owner rejected v29’s full-width green header. BengaluruBus.one remains a reference for bus behavior and the route-family colors.

Codex published the correction on the existing Site as v31 on 8 December at 19:07 IST from application commit `9c1cb811e0ed85afc552ad92330ca6fbfd9a6274`. The upper-left search pill joins its results while typing. Fleet freshness sits at the upper right on wide screens and below search on phones. The map key sits at the lower left. Location and zoom sit at the lower right above attribution. Desktop details float beside the selected point. On narrow screens a scrollable bottom sheet leaves the pin, map controls and attribution visible. [Google Maps measurements and interactions](docs/google-ui-dec8.md)

## Verified public release · 8 December 2026

Codex published v30 to the existing Nagar Yatri Site on 8 December at 07:42 IST from application commit `35665697465d4e51bc29b02baa5dba5e8b7d20ff`. Public desktop WebGL and touch-sized Canvas both retained the rider’s chosen 362-C timetable pattern when the next location report arrived. Both restored a shared 500-D stop and recovered from a demo outage with the selected stop and camera in place. Eighteen public assets matched the release. The v26 to v30 comparison includes the v27 and v28 changes made during the handoff. [Findings and screenshots](docs/redesign-dec7/README.md) · [Public test matrix](docs/redesign-dec7/verification.md#public-v30-checks)

One public desktop capture displayed the partial map tile warning. Native Android keyboard behavior, physical GPS and on-road fleet accuracy remain unverified. For the next change to bus selection, repeat the changing-timestamp and overlap checks against both public renderers.

## Rider layout and fleet selection redesign · 7 December 2026

Public v29 checks found that a new fix timestamp could clear a timetable pattern chosen for an ambiguous report. A follow-up retains the rider’s explicit choice for that vehicle and route while it remains a valid match. Desktop WebGL and touch-sized Canvas passed the changing-timestamp fixture before publication.

The [redesign audit](docs/redesign-dec7/README.md) started from public v26 and GitHub handoff `c4fab00`. During the audit another editor published the focused-bus update `309c441` as v27. The subsequent v28 confirmed-trip correction (application `ec95359`, handoff `4467e04`) was also reconciled before publication. The redesign incorporates its route-colored geometry, reported peers, matched stops, pattern selector and Show all buses action. It adds a separate map and selection panel, keyboard navigation, route-line recovery and explicit choices for overlapping reports. The existing public Site published v29 from `c543066` on 7 December at 21:12 IST. Eighteen served files matched the release tree byte-for-byte, including the homepage, both renderer paths, badge definitions, route and stop data. [Public checks and comparison images](docs/redesign-dec7/verification.md).

## Focus a bus route · 7 December 2026

Codex compared a 500-D marker on BengaluruBus.one with v26. The reference framed the route, displayed same-route vehicles and stop rings, highlighted the tracked bus, and offered Show All Buses. The update adds that interaction to the live map, including route-colored geometry, endpoint rings, a timetable-pattern chooser for ambiguous reports, and provider-reported stop highlighting when the identifier matches the selected stop sequence. With a fresh exact-trip fix, a stop within 120 m can be labeled as nearby if it is at least 50 m closer than every other stop. This does not establish arrival or departure. Unassigned reports keep their details and the citywide context. Refreshes preserve the camera. Public Site v27 (application `309c441`) shipped this interaction. A published 362-C selection showed seven reports for the route and the Beguru to Shivajinagara Bus Station direction. Public Site v28 (application `ec95359`) fixes an empty direction chooser appearing for confirmed trips. The published 362-C regression passed on desktop WebGL and 393 × 851 responsive Canvas using controlled reports. Both verified the 33-stop Beguru trip, route-only markers, camera stability on refresh, confirmed and ambiguous directions, and Show all buses. All 16 Node tests and the Bengaluru timetable check passed. Rerun `tests/bus_focus.py` on both renderers after changing bus selection.

## Reference route badges · 7 December 2026

Codex measured five distinct bus badge fills on BengaluruBus.one across two map zoom levels. The implementation matches the displayed route families: blue `#2563EB` for other or unassigned routes, green `#059669` for V routes, sky blue `#0284C7` for KIA, purple `#7C3AED` for MF and 500-series routes, and orange `#EA580C` for KBS and G routes. For example, 500-D is purple and V-500D is green. These rules reflect observed route badges. The map key and both citywide and route-specific markers share the palette. The timetable continues to supply service details. This supersedes the v25 badge colors below. Public Site v26 (application commit `2b5e035`) was verified on desktop WebGL and a 393 × 851 responsive Canvas view. Both loaded the public fleet. Controlled reports on the deployed page confirmed the five computed badge fills on seven route numbers, five matching legend swatches, blue heading arrows, and preserved color on selection. The route-specific 500-D demo also rendered purple. All 13 Node tests and the timetable integrity check passed. Recheck the reference if new route families appear.

## Bus service colors · 7 December 2026

Public Site v25 (application `05f8443`) was verified on desktop WebGL and responsive Canvas. Both rendered multiple marker colors, the eight labeled key entries and a service label on selection. A public feed check included ordinary, Vajra, airport, feeder, express, Divya Darshana, mixed and unconfirmed reports. White badge text has at least 5.56:1 contrast across the palette. All twelve Node tests and the timetable integrity check passed.

The [BengaluruBus.one map](https://bengalurubus.one/) showed blue, green, purple and orange route badges. V-500D appeared green and MF-42 appeared purple in the inspected view. Its public interface also lists vehicle categories including AC, low-floor, express, feeder and standard. Nagar Yatri uses its own timetable service palette in place of v20’s all-blue markers. Colors follow the matched route ID’s Reclaim GTFS service description, with the MF route designation for metro feeders. They describe scheduled service; low-floor equipment and the physical bus model are unverified. Mixed and unconfirmed services use gray. Dashed rings indicate older or untimed reports. Check the Map key and tap an individual bus to read its service.

## Rider UX and recovery · 7 December 2026

Public Site v24 (application `46f19c8`) fixes seven [rider UX findings](docs/rider-audit/ux-dec7.md). Public WebGL and responsive Canvas checks passed for stop and route sharing, direction changes, recovery and boarding. Demo markers returned after 5.4–5.6 seconds without moving the map. Keyboard-only search, timetable retry and stale-link recovery passed. Rerun the two browser suites linked in the audit after search or navigation changes.

## Fleet status, controls and rider location · 7 December 2026

Public Site v23 (application commit `3516043`) was verified on 7 December. Production browser tests checked seven sizes from 320 to 1,440 pixels, including landscape. Search, status, map key, location and zoom controls were within the viewport and did not overlap each other. The status clock advanced and automatic polling completed in desktop WebGL and phone-sized Canvas. Simulated device coordinates produced one centered blue dot after repeat presses; simulated denial, delayed feed, outage, empty feed and recovery behaved as expected. Physical GPS remains untested. The 12 Node tests and timetable validation passed.

At 08:17 IST on 7 December one Reclaim-backed snapshot contained 4,526 reports, 3,247 with a route and 79 with a valid fix at most 90 seconds old. The reference site's publicly indexed count was obtained separately and cannot establish relative fleet coverage.

The status pill ticks every second and distinguishes the last successful site check from the provider feed timestamp. The app polls once every 30 seconds while visible and rechecks when the tab returns. A green dot indicates a feed timestamp within 90 seconds. A delay or outage changes both the color and text. The map key explains the total, recent and route-assigned counts and supports filtering to recent positions. These are feed observations, not a verified count of buses in service. The reference's indexed status and rider screenshots informed the layout; its filtering rules and network polling interval are unknown.

Search and status share the same height. Map controls reserve room for attribution. My location places a blue dot on the map and reports device accuracy when supplied, with pending and error feedback. Tapping again obtains a new fix. No rider coordinates are sent to the fleet API. Camera zoom and recenter respect reduced motion.

## Tapping a reported bus · 7 December 2026

Public Site v21 (application commit `d78d2a0`) was verified in Chrome. A 401-R bus opened the BEML Layout 5th Stage to Yelahanka Old Town pattern with 67 stops, independently selectable from its 68-stop variant. An unassigned marker opened the unconfirmed state. Closing it restored marker focus. The route filter updated the viewport count and restored all reports when switched off. All 12 Node tests and timetable validation passed.

A marker opens a compact route card. An exact static trip contributes its shape ID. A uniquely matched timetable pattern draws its line without moving the map and links to its ordered stops. Selecting another bus replaces the path. Close, Escape, or a background tap clears it. Opening and closing respect reduced motion. The map key includes an optional filter for vehicles with assigned routes.

In one Reclaim snapshot, 3,188 of 4,349 position records included both route and trip IDs and 1,161 included neither. The paired trip-update sample contained 3,188 records. Unassigned observations remain visible by default. The map uses explicit unconfirmed states for missing or conflicting assignments. The reference author's public feature description and the supplied screenshot informed this interaction. The reference site's precise animation was unverified.

## Transit colors · 7 December 2026

Public Site v20 (application commit `254a51a`) was verified in Chrome on the deployed map. Selecting a dashed blue 146-B marker opened its destination, four-minute fix age and stale status. All 12 Node tests and the timetable validation passed.

The reference screenshot uses compact blue route labels above white direction discs. The previous citywide palette used brown for old or untimed reports and green for grouped buses. The new palette keeps every bus and cluster blue. Dashed rings identify older or untimed reports, and a double ring identifies the selected bus. Route overlays, boarding pins, the map key, focused controls and search use the same blue family on both renderers.

## Map interface · 7 December 2026

Public Site v19 (application commit `f183ee6`) was verified on December 7 in desktop Chromium and a phone-sized touch viewport using the Canvas fallback. Checks covered live fleet loading, route and stop search, closing a selection, preserving serving routes during another search, and opening a shared stop link. Physical-device testing is pending.

The live fleet opens on a full-screen Bengaluru map. Search is a floating control at the top left. Selecting a route or stop opens a dismissible card on desktop and a bottom sheet on narrow screens. Closing the selection restores the fleet at the current camera position. The map key, location and zoom controls are on the right. The UI uses the existing open basemap and Reclaim feed. Shared links still open their selected route or stop.

## Citywide live map

Public Site v18 (application commit `fc3adef`) was verified on desktop WebGL and phone-sized Canvas. Desktop showed 2,655 reported, 455 in view and nine after zooming; phone showed 2,686 reported, 169 in view and 18 after zooming. Both opened an individual bus detail and returned to route search. These are time-specific feed observations.

The homepage opens the Reclaim fleet across routes. Counts use all reported vehicles, including stale and unassigned positions. The in-view count uses viewport coordinates before grouping; zooming in separates groups. Tap a bus for fix age and direction. In v18, Search routes & stops opened a separate timetable explorer. The December 7 design integrates search into the live map.

## Bengaluru phase-one launch steps · 6 December 2026

| Step | Status | Deliverable |
|---|---|---|
| 1 | Complete | Shared GitHub repository, editor handoff and public ChatGPT Site. |
| 2 | Complete | Citywide route and stop search, direction selection, ordered stops and a flat map. |
| 3 | Complete | Shareable route, direction and stop links with stale-link recovery. |
| 4 | Complete | Timetable validation. Current release passed. Removing one referenced stop from a temporary copy correctly flagged 135 references, including 500-D toward Hebbala. |
| 5 | Complete | Weeklong feed study, offline fleet validation and synthetic demo with freshness and outage handling. |
| 6 | Complete | v15 publication and served-file comparison. Public desktop WebGL and phone-sized Canvas rider journeys passed on v15. The demo recovered in 5.3 and 5.4 seconds respectively and preserved the selected stop and 36-stop list. |
| 7 | Emulated launch checks passed | Public Chromium 156.0.8078.79, touch viewport 393 × 851, reduced to 510 px high during search. Both WebGL and Canvas passed stop search, direction changes, route and standalone stop sharing in fresh contexts, demo off on arrival, and outage recovery with selection preserved (5.3 s WebGL, 5.5 s Canvas). Recommend announcing the timetable explorer. Physical Android and native keyboard checks remain follow-up work. |
| 8 | Reclaim selected | Owner confirmed permission to use Reclaim. Specific pricing and terms were not independently verified. Provider documents 15–30 second polling. IUDX Consumer registration succeeded. The BMTC resource was absent from the signed-in access-request list on rs.cos.iudx.org.in. This optional source remains unapproved. |
| 9 | Published and verified | Public Site v16 (application commit `c8b9a0d`) serves Reclaim positions through a shared 30-second per-isolate reader. Select a timetable route and enable Live buses. Public touch-sized WebGL and Canvas both showed 11 reported buses on 500-D across both directions, individual ages and stale labels, then switched back to the two demo markers. In one public citywide snapshot at 21:46 IST, 300 of 2,712 deduplicated vehicle records were within 90 seconds; 1,191 matched a static trip, 211 only a route and 1,310 were unassigned. Route views exclude unassigned records. Continue measuring freshness and coverage over time. |
| 10 | Pending | Compare displayed vehicles against independent in-service counts by place, time and direction, and decide what live coverage riders can rely on. |

## Worldwide urban roads · 6 December 2026

Codex updated the shared road hierarchy and built worldwide regional-road, locality and landmark tiles. The [four-city audit](docs/map-audit/urban-roads.md) measures street widths and contrast across Bengaluru, Mumbai, London and Tokyo. The earlier 79.2% is the historical four-view Indian score. It does not measure worldwide map similarity. Public Site v15 shipped application commit `2e3aa27` after reconciling the parallel v14 boarding and naming changes (`af15f6b`, handoff `a82034f`). Ten public assets matched the checkout, including the public HTML, both renderer entry points, map style, favicon and three overview tiles. The live demo endpoint returned three synthetic vehicles. Twelve Node tests, five Python tests, style validation and the timetable integrity check passed. On the public Site, desktop WebGL and phone-sized touch-emulated Canvas both passed the boarding and sharing journeys, both 36-stop 500-D directions, Demo on/off, Anjanapura search and zooming in and out. Regional roads rendered in southern India and central Europe, and London rendered neighbourhoods and landmarks from the worldwide tiles.

## Boarding and map audit · 6 December 2026

The [rider audit](docs/rider-audit/README.md) compares the existing public v13 release against Google Maps and tests new boarding directions, selected-stop symbols, English display, service explanations and map return controls. v13 application `94c6e63` and handoff `6ef6d73` were reconciled before editing. Public Site v14 published application commit `af15f6b` at 20:59 IST on 6 December. The public HTML, JavaScript, style, three symbol images and timetable files matched the release checkout (13 checks); the synthetic endpoint returned three vehicles. Public desktop WebGL and touch-emulated Canvas passed the six rider journeys with a Kannada browser preference. The 500-D outage went from two markers to zero and back to two in 5.4 seconds on each renderer, preserving the selected stop and 36-stop list. Show stop returned within 0.2 CSS px of center. [Verification](docs/rider-audit/verification.md).

## Regional map audit · 6 December 2026

Codex tested the new regional basemap and neighbourhood/street label placement against four matched Google views. The sample scored 19/24 (79.2%), up from 16/24 (66.7%). Site v13 shipped commit `94c6e63` at approximately 13:08 IST. Public WebGL and phone-sized Canvas checks passed, and the deployed assets matched GitHub. The v12 sharing and opt-in demo fleet remain available. [Scorecard, screenshots, sources and remaining gaps](docs/map-audit/regional-labels.md)

## Team status · updated 8 December 2026

| Area | Latest recorded evidence | Next step |
|---|---|---|
| Current public layout | Site v31 restored the full-screen live fleet, floating search and corner controls. | Repeat the [floating-control checks](docs/google-ui-dec8.md#public-verification) after changes to search, selected stops or attribution. |
| Worldwide basemap | Public v15 (`2e3aa27`) applies the revised road widths and colours worldwide in WebGL and Canvas. Across 28 sampled transects at Google zoom 12 the four-city median secondary-width errors averaged 1.43 px in v13 and 0.50 px in v15. | Mumbai secondary roads are still heavy and major roads in Tokyo need more contrast. Measure these at adjacent zooms and in more cities before estimating broader similarity. [Matched views and measurements](docs/map-audit/urban-roads.md) |
| Boarding and directions | Public v14 (`af15f6b`) ships direction-specific boarding hints, persistent selected pins, validated route chevrons, English naming, map and fleet keys, Back and return-to-selection controls. v13 (`94c6e63`) remains the before-audit baseline. | Recheck matching sides at SI Apartment and the shared terminal at Silk Board after timetable changes. Confirm walking access and bays from an authorized source. [Evidence and findings](docs/rider-audit/README.md) |
| Route and stop sharing | Copy link captures the route ID, headsign, shape and optional focused stop. Verified on the public Site in fresh Pixel 7 Chromium emulation on 6 December: copying Hebbala-bound 500-D at Bellanduru City Light Appartment reopened that direction and stop. Replacing the stop ID with a retired ID opened route search, where Central Silk Board could be selected. | Recheck a shared 500-D stop after timetable refreshes. |
| Timetable checks | The [Bengaluru baseline](scripts/bengaluru-timetable-baseline.json) at `d8cb8fd` passed with 9,350 patterns, 5,359 route IDs, 5,211 displayed route names and 10,165 stops. Removing Bellanduru City Light Appartment (`SjGqOTi0`) from a copy flagged 135 broken references, including stop 9 on 500-D toward Hebbala. Separate copies with a missing latitude and an extra pattern both failed. | Review reported count changes against the new feed before revising the baseline. |
| Responsive rider journey | Site v12 passed the stop-selection fix, both 215-B directions and 500-D outage recovery. Standalone stop links and the existing 500-D sharing and stale-link cases passed on the public URL. | Repeat these responsive checks after changes to search, sharing or fleet display. |
| Map and interaction checks | Desktop WebGL and phone-sized Canvas smoke checks passed for route 500-D, both 36-stop directions, the Demo marker and Anjanapura search. Five same-centre mobile views scored 20/30 (66.7%) for v7 and v6 and 17/30 (56.7%) for the reconstructed original style. The earlier v5 desktop sample scored 19/30. | Repeat the 500-D and Anjanapura checks after map or data changes. Record the device, release and any regressions. |
| Live fleet study | 28 scheduled snapshots, Nov 29–Dec 5, plus the Nov 28 historical baseline. Of 93,458 position records, 16,193 met the 90-second target. [Dated fleet and direction rows](research/2026-12-05-feed-scorecard.csv). | Keep demo labeling. The 6 December check found the paired timetable identical. 40,494 of 40,813 unmatched weekly positions lacked a trip ID. Validate active buses independently. |
| Fleet validation | [Offline road snapshot checker and observation guide](research/fleet-validation.md) verified with five synthetic tests and the documented CLI example on 6 December. | Collect the first independently verified road snapshot and a comparable display capture once real markers are available. Actual fleet accuracy remains unmeasured. |
| Phase One launch milestone 1 | Completed the [local synthetic snapshot API](backend/README.md). Verified freshness, assignment, deduplication, shared refresh, outage and recovery. Five Node tests and five existing Python tests passed. Default CLI returned 200 with three demo vehicles; missing-file CLI returned 503 with unknown vehicles. | Milestone 2 is production source selection and display rights. IUDX remains on hold. The public synthetic integration is recorded below. |
| Phase One launch milestone 2 | Reclaim documents keyless realtime reads and 15–30 second polling. Production price, caching and public-display rights remain unconfirmed. [Source decision](research/2026-12-06-live-access-and-route-matching.md#launch-milestone-2--route-without-iudx). | [Reclaim issue #3](https://github.com/reclaimchennai/India_GTFS/issues/3) was submitted and verified open with no replies on 6 December. Review the maintainer’s response when available. Continue development with synthetic snapshots. |
| Phase One launch milestone 3 | The published demo shows two synthetic vehicles for 500-D, one stale, and a third unassigned vehicle in All demo vehicles. A duplicate observation produces one marker. On both renderers, a simulated outage cleared the markers, kept the 36-stop list and recovered on the next poll. Six Node tests and five Python tests passed. | Exercise the same interface with an approved production source once rights and terms are clear, then compare displayed vehicles with independent field observations. |
| Production data access | IUDX lists a restricted BMTC vehicle stream. Public display rights and cost remain open. [Access evidence, matching breakdown and request brief](research/2026-12-06-live-access-and-route-matching.md). | Consumer registration completed. No BMTC access request was submitted. The [developer documentation repository](https://github.com/datakaveri/iudx-developer-docs) is a reference for future evaluation. |

The browser favicon uses the header’s dark green N on lime in four icon sizes.

## Responsive rider test · 6 December 2026

Tested public Site v11 with Chromium 156.0.8078.79, WebGL, emulated Pixel 7 touch input and a 393 × 851 CSS-pixel viewport. The keyboard check used a reduced viewport height of 510 pixels with the search field focused. Native Android keyboard behavior remains untested.

1. From the default 500-D view, focus search, reduce the available height, type **Anjanapura RTO Office**, and tap its stop result. The row was visible and tappable without scrolling. Both 215-B serving directions then fit above the bottom edge. At this point the details still read **Route 500-D** alongside **Stop · Anjanapura RTO Office**. Reproduced twice through the stop selection, with the conflicting labels confirmed on the second run.
2. Tap **215-B · Anjanapura RTO Office**, restore full height, switch direction to **KR Market**, and tap the first stop. Both directions listed 24 stops. The selected-stop text and map popup returned to **Anjanapura RTO Office**.
3. Search **500-D**, select **Hebbala**, enable **Demo fleet**, tap the ninth stop (Bellanduru City Light Appartment), then drag the map off the stop. Tap **Simulate outage** and leave the map alone. Both markers disappeared, the unavailable status appeared and the list retained 36 stops. Both markers returned after about five seconds. The camera stayed at 12.925265° N, 77.672567° E, zoom 15 before, during and after recovery.

Follow-up on 6 December: public v12 (`b6c7dda`) resolved the misleading 500-D details in step 1. In Chromium 156 with the same responsive dimensions, the stop view cleared the previous route, hid the direction selector, and showed both tappable 215-B choices. Opening [?stop=02iHgXGQ](https://nagar-yatri.beigemotor3.chatgpt.site/?stop=02iHgXGQ) in another tab restored that view. Steps 2 and 3 passed again. The fleet returned in about five seconds at the identical center and zoom. A separate fresh-session test restored a shared Hebbala-bound 500-D stop and recovered from an expired stop ID via search.

## Colour and camera audit · 6 December

The [five-zoom comparison and interaction findings](docs/map-audit/colour-motion.md) record a 21/30 visual score for the revised palette. Camera travel now scales with screen distance and respects reduced-motion preferences.

## India-wide marker conventions · 6 December 2026

Use the same POI categories, symbols, language and zoom rules across the entire basemap. The Bengaluru timetable is a separate local overlay. A known category can use its verified icon. Other named destinations can use an English label. Unnamed gates and obscure fixtures do not need a generic pin. Keep useful symbols for services such as public transport, hospitals, parking and toilets. The earlier circle fallback described below is superseded.

Site v7 published on 6 December at 07:38 IST. The public style and Canvas bus pictogram matched the application commit. The two WebGL screenshots of Anjanapura 60 Feet Road showed six unnamed gates before the cleanup and zero after. One complete road label replaced two in the same crop. WebGL and Canvas checks covered delayed route loading, selected-stop focus, zoom-out dismissal, 500-D direction changes and Demo on/off. [Coverage, limitations and screenshots](docs/map-audit/marker-cleanup.md)

## Map styling audit · 5 December 2026

The English Google Maps desktop sample showed a pale local-road grid, stronger blue-grey arterial roads, mint parks, cyan water, category icons and selective street labels. At Majestic, building outlines, bus-bay geometry and one-way arrows remained visible at close scale. The previous Liberty style hid its only footprint layer at zoom 14. A production browser without WebGL showed a blank map alongside a working 500-D list.

The published revision retains flat footprints above zoom 14, adds address numbers from 18, extends named relief features, differentiates motorway/arterial/local colours and adds a sprite fallback for POIs. Source ranks still control symbol eligibility at zooms 13/14/15.5. Bus stops enter at 14 and names at 16. English labels use tagged English names or the tile's English compatibility field when it matches its Latin proper name. Missing names leave the available icon or geometry. The timetable keeps its supplied stop names. A lazy-loaded OpenLayers Canvas renderer uses the same open style when MapLibre initialization fails. Rotation is disabled on both renderers. The Canvas vendor module is bundled from scripts/canvas/vendor.js using ol 10.11.0, ol-mapbox-style 13.10.0 and esbuild 0.28.2.

The November 22 OpenFreeMap snapshot exposes 16 vector source layers and the sprite index has 264 entries including variants. One z14 source tile at Anjanapura RTO Office contained 482 POI features, 38 explicit name:en values and 176 features with neither a class nor subclass sprite. Corresponding POI counts were 2,389 at Majestic, 1,624 at Central Silk Board, 2,293 at Connaught Place, 1,570 in Mumbai, one near Nanjangud and 5,070 in central London. These counts include tile buffers and precede rank/zoom filters and collisions. The static timetable separately contains 10,165 Bengaluru stop records.

Compare matched viewport crops using geometry/coverage, label hierarchy, contrast, route/search relevance and viewport usability. Score each observed dimension 0–2 and report the denominator with every percentage. Recheck at multiple zooms and on mobile before generalizing. Style validation and both 36-stop 500-D direction/shape checks passed before publication.

Version 4 (3152cf4) was published and browser-tested on 5 December. Desktop WebGL and mobile Canvas both loaded route 500-D, switched direction, showed its Demo marker and returned both 215-B directions for Anjanapura RTO Office. A same-centre Google z21 observation showed a residential street spanning roughly 50 CSS pixels. The follow-up scales local roads from neighbourhood lines to approximately 46 pixels at that scale, with distinct service-road and arterial widths. A Delhi tile also contained a Devanagari-only name:en tag with a Latin proper-name counterpart. The follow-up handles this observed case.

Version 5 (`5f205a6`) was published successfully on 5 December at 17:42 IST. The served style matched the GitHub file byte-for-byte. On the public Site, the reviewer checked Anjanapura at five scales, the maximum application zoom, 500-D, both directions, the Demo marker, serving routes, desktop and a phone-sized viewport. The five-view visual score went from 18/30 in v4 to 19/30 in v5. On the pre-change non-WebGL device the map was blank and the initial visual score was 0/6. The visual rubric assesses geometry, labels and contrast. It is distinct from the end-to-end task score, which improved from 3/10 to 8/10 on that browser. The next priority is label placement for named minor roads and crowded terminal stops. [Measurements and release evidence](docs/map-audit/README.md).

A source-level follow-up verified an English 3rd Main Road segment within 5 metres of the RTO stop. Version 6 reduces road-label spacing at close zoom and maps rail POIs to the verified railway sprite. The sprite catalogue has railway and no rail entry.

Version 6 (`c656d0b`) was published on 5 December at 17:46 IST. On 6 December the served map style matched the application commit and passed MapLibre style validation. Live WebGL desktop and emulated Canvas phone checks passed both 500-D directions, Demo on/off and Anjanapura's 215-B serving routes. See the [photo sequence, per-zoom scores and remaining map gaps](docs/map-audit/README.md).

## Keeping this handoff current

Share the GitHub `main` link so future contributors see the latest revision. Each editor owns the update for their work, including research and tests that produce no deployment. Refresh the table above when status changes and retain dated decisions and source evidence below. Repository-wide editor instructions live in [AGENTS.md](AGENTS.md).

## Start here

- [GitHub repository](https://github.com/shubhfolio565/nagar-yatri), branch `main`. Each contributor uses their own GitHub access.
- [Existing public Nagar Yatri Site](https://nagar-yatri.beigemotor3.chatgpt.site). Sites project ID `appgprj_6b13f5ef29e48191b38b775ce900cad9` is tracked in `.openai/hosting.json`. An editor needs edit access to this same Site as well as write access to the GitHub repo.
- Last confirmed application release is Site v31 (`9c1cb81`). Site v30 (`3566569`) fixed timetable-pattern retention. Site v25 (`05f8443`) introduced the service colors before the v26 badge audit. Site v24 (`46f19c8`) improved search and recovery. Earlier v13 application: `94c6e63`. Site v12 (`b6c7dda`) corrected stop browsing. Site v11 introduced sharing and Site v10 published the synthetic fleet. Version 9 (`b96f52d`) updated the colours and camera. Version 8 (`af9af9f`) added the favicon. Version 7 (`5ec668d`) standardized map markers. Version 6 (`c656d0b`) adjusted street labels and rail symbols. Version 5 (`5f205a6`) expanded street widths at close zoom. Version 4 (`3152cf4`) introduced the English styling and Canvas fallback. Version 3 (`d691846`) shipped nearby stops and landmark changes. Earlier releases: `3e6412f` introduced the citywide explorer and `5397ec6` introduced the cooler street style. This handoff is a subsequent documentation change.

## Product decisions

Nagar Yatri is the chosen pan-India name. Phase one covers Bengaluru buses citywide. The three routes in the feed study are measurement examples only. Later possibilities include Chennai, Mumbai, Hyderabad, metros, a city switcher and current-location selection. The owner expects at least 10,000 monthly users and wants zero map spend. Google Maps is the visual reference. BengaluruBus.one is a rider-experience reference. The project uses its own interface and open map sources. ChatGPT Sites currently hosts the site. A free Vercel domain was discussed for later. Domain registration, live fleet completeness, and future hosting economics remain unconfirmed.

## What riders can use today

Search timetable routes and stops, choose a direction or trip pattern, see its line and ordered stops, tap stops and find serving routes. A static import contains 9,350 patterns, 5,211 distinct displayed route names and 10,165 stop records. These counts describe a timetable snapshot. A stop record can represent one side of a road. Select **Demo fleet** on 500-D to see two sample vehicles with observation ages. **All demo vehicles** also shows the vehicle with an unknown route. The demo uses invented positions and does not read rider or bus GPS. Live GPS, verified arrivals, fare calculation and multimodal journey planning remain future work.

The map is flat MapLibre GL JS with a customized OpenFreeMap Liberty style. Keep 3-D buildings off. The visual priorities are a subtle directional marker, legible route number, muted local streets, stronger major-road names, mint parks and readable landmarks. OpenStreetMap-derived tiles update on the provider’s schedule. The bundled timetable requires a separate refresh. Preserve source and licence attribution.

The Anjanapura audit compared street hierarchy, park shading, POI density and bilingual labels. Priority POIs now begin at zoom 13, nearby timetable stops at 14 and stop names at 16. That release displayed Kannada when supplied. The December English-only revision supersedes this behaviour. A roughly 2.4 km square around Anjanapura contained 28 distinct place-name records, 10 with Kannada names, and 31 timetable stop records. Coverage differs across streets. For a repeatable visual check, search **Anjanapura RTO Office** and zoom in. For route checks, search **500-D**, switch between Hebbala and Central Silk Board, and toggle the demo marker.

## Source and deployment

The site is buildless HTML/CSS/JS. Start at `dist/index.html`, `dist/app.js` and `dist/style.css`. The basemap layers and zoom rules are in `dist/liberty.json`. MapLibre is bundled under `dist/vendor/`. Generated routes, stops and shape buckets are in `dist/data/`. Run `python3 scripts/check_timetable.py` from the repository root to audit the committed snapshot. Add `--data-dir PATH` to check a candidate directory containing routes.json and stops.json. The GTFS importer runs the same check before writing the new timetable, and the Site packaging script checks the files before bundling. Any count increase or decrease flags the update for review. For an intentional change, document the reason here and update the expected counts in `scripts/bengaluru-timetable-baseline.json` before rerunning. Static hosting serves `dist/`. No production live-feed service or application database has been deployed.

For two or three editors, fetch the latest GitHub main and compare it with the existing Sites source before editing. Work on a short branch when edits overlap, merge on GitHub, and choose one editor to publish a given release. Use the Sites workflow for the project ID above, reconcile any newer Site changes, and publish the merged application commit to the existing audience. GitHub and Sites have separate source remotes. A GitHub push alone has not been configured to publish the Site. Verify the deployment succeeded and record its commit here. Keep private credentials in the platform connection. This document can travel between accounts without them.

## Live-data investigation and open decisions

[Reclaim static GTFS](https://maps.reclaim.city/gtfs/bengaluru.zip) supplies stop, route and trip identifiers. Candidate realtime endpoints are [vehicle positions](https://maps.reclaim.city/bengaluru/rt/vehicle_positions.pb) and [trip updates](https://maps.reclaim.city/bengaluru/rt/trip_updates.pb). Provenance leads include [Reclaim API docs](https://api.reclaim.city/docs/#buses), [India GTFS](https://github.com/reclaimchennai/India_GTFS) and [Vonter BMTC GTFS](https://github.com/Vonter/bmtc-gtfs). A public URL alone does not establish rights to redistribute live positions. Free official BMTC production API access, onboarding terms, service levels and citywide coverage are unresolved.

A recorded 28 November 2026 observation at 22:51:55 IST had 1,335 timestamped Reclaim vehicle records, one aged 0–90 seconds, median age 365 seconds and p90 age 1,374 seconds. Only 306 joined to a static trip and route in that observation. This single sample cannot establish typical freshness, physical fleet completeness or ETA accuracy.

Two scheduled investigations were requested in the original account. One researched BMTC/AVLS access, licensed partners, dispatch evidence and fleet completeness, with a Dec 1 14:00 IST target. The other sampled Reclaim for one week, with a Dec 5 22:00 IST summary target. Retrieve the original task results for final counts and status. A fresh editor chat may not inherit those schedules or workspace files. The original workspace used `work/bmtc-observations.jsonl` and `work/bmtc-research/source-ledger.json`.

Compare exact 500-D, KIA-8 and MF-5 in both directions using paired static identifiers. Record sample time, missing/future timestamps, median/p90 age, share within 90 seconds, route/trip/direction matches, failures and peak/off-peak gaps. Preserve aggregate observations. BengaluruBus.one prohibits automated scraping. Its prior aggregate is historical only. KIA Live returned HTTP 403 and was excluded from polling. The ONDC anecdote concerned metro access and does not establish a BMTC fleet API.

The owner wants four real in-service buses on a road to appear as four markers. To substantiate this, compare matched vehicles by road segment, direction and time against independent dispatch or field counts. Measure missing vehicles, false markers, duplicates and latency. Two apps sharing an upstream feed are insufficient corroboration. Validate ETAs separately against observed arrivals.

A possible next backend, pending permission and quality evidence, is a shared server-side feed reader with a latest-position cache, stable vehicle IDs, timestamp checks and a versioned static GTFS join. Let all users read the cached snapshot. Expose observation age and stale/missing status explicitly. Database vendor, refresh interval and production budget are still open decisions.

## Prompt for a new editor

“Read PROJECT_CONTEXT.md in shubhfolio565/nagar-yatri. Check current main and the existing Nagar Yatri Site against the release noted there. Summarize what is live and any newer changes. Use this existing repository and Site for my next task. After publishing a change, update this handoff with the commit, verification and outstanding work.”
