# Rider journeys and service recovery · 7 December 2026

## How to reproduce

Use Chromium with a clean profile. At 393 × 851 CSS px, enable touch, then reduce the height to 510 px with the search input focused to model the area left by a keyboard. The captures use DPR 1. These are responsive tests without a physical Android keyboard. The desktop profile is 1280 × 830 CSS px with software WebGL. A separate 393 px touch profile has WebGL disabled to select Canvas. Browser-language preference is Kannada (India). Visible route, destination, stop and service strings in the tested flows are English.

| Rider task | Steps and expected outcome | Public v26 evidence |
|---|---|---|
| Find a stop and return | Find Anjanapura RTO Office, choose 215-B toward Anjanapura, switch to KR Market, select Anjanapura again. | Both 24-stop patterns and the original stop appeared. Keyboard search selected the stop and exposed both serving directions. |
| Share an exact stop | Select Bellanduru City Light Appartment, copy the Hebbala-bound 500-D link, reopen in another profile. Open an invalid route, then search again. | Independent tabs restored standalone Anjanapura and 500-D, Hebbala, Bellanduru. An invalid route exposed search and Anjanapura was selectable. |
| Resolve overlapping buses | Supply two report IDs at identical coordinates. Focus their group, press Enter, select each, then dismiss. Read an unassigned report and a stale 500-D separately. | At overview the group zoomed, then collapsed into overlapping markers. In the desktop run focus fell to BODY; the close-zoom card presented no member picker. Stale, unassigned and basic Escape focus return worked for separated reports. |
| Outage on 500-D | Choose the Hebbala direction and Bellanduru, enable Demo fleet, zoom, simulate outage and wait for retry. | Two purple demo badges became zero with the unavailable message, then two again 5.4 s later. Canvas held the stop tip at (197, 426) relative to the map throughout. Direction and the 36-stop list persisted. |
| Recover under pressure | Try no matching stop, valid search, refused device location, recent and assigned filters, delayed feed, successful empty feed, 503 and restored feed. | Desktop returned distinct delayed, current-empty and offline states, then nine synthetic records on recovery. Location denial explained the browser permission. Both filters reduced the fixture to seven but the label only said “recent”. |
| Use the keyboard | Abort the first timetable request, press Retry, choose a search result with the keyboard, use copy with clipboard access denied, open the copied link, then exercise Back/Forward. | The keyboard recovery suite passed on public v26. Timetable retry, manual copy, fresh-link restore and browser history worked. |

## Data provenance and integrity

The v26 desktop run received 5,179 reports from the public live endpoint; 368 had fixes within 90 seconds and 3,738 had a route assignment. An independent phone run received 5,174 reports, 405 recent and 3,717 assigned. These snapshots have different check times. The real-data card showed a route, timetable direction and last-fix age. The repeatable rare-state tests injected synthetic reports only inside the browser. Production data and API state were untouched.

The timetable has 9,350 patterns, 5,359 route IDs, 5,211 displayed names and 10,165 stops, matching the baseline with zero invalid coordinates or broken references. Removing Bellanduru record `SjGqOTi0` from a disposable copy produced exit 1 and 135 broken references, including 500-D toward Hebbala, shape `5TOdeIPI`, stop #9. On the baseline, 13 Node tests and five Python tests passed.

For fixture and keyboard reproduction use the repository's `tests/radar_overlap.py`, `tests/search_recovery.py` and `tests/rider_journeys.py`. The last test covers the full sequence of routes, links, outage/recovery, selection and Back. Use `python scripts/check_timetable.py` for the data check. The reference audit and layout report record cross-site observations and the viewport matrix.

## Before-and-after views

The left images show public v26 and the right images show public v30. The busy-map pair uses the same opening camera and 1280 × 830 desktop viewport. The two public feed samples changed between runs. The count and arrangement of buses therefore cannot measure fleet growth or accuracy. The phone pairs use 393 CSS pixels of width, the same 500-D route state and the Canvas renderer. Search is tested at 510 px of height and boarding at 851 px. The redesign gives the selected stop a separate panel, so equal viewport size leaves a different amount of map available.

![Bengaluru citywide feed before and after the redesign](compare-busy.jpg)

![Anjanapura search with a shortened phone viewport](compare-search.jpg)

![Central Silk Board selected on the Hebbala-bound 500-D](compare-stop.jpg)

## Candidate results

The desktop WebGL end-to-end journey passed both 215-B directions, stop-only and route-direction-stop links in fresh profiles, the retired-stop fallback, Back, keyboard-accessible legend and a valid empty demo response. On panned 500-D, the demo recovered from zero markers to two in 5.6 seconds with no camera, selected-stop or direction change. Explicit recentring put the pin tip within 0.2 CSS px of the center. In a separate phone Canvas test the same 500-D route, Bellanduru selection and 36-stop list survived the simulated outage. The pin remained at (197, 207) throughout, purple markers returned after 5.4 seconds, and their computed fill was rgb(124, 58, 237). The public live feed used by the preview delivered 4,753 reports in one desktop run. The card for an actual 171-G report displayed its bus ID, destination, heading and stale last-fix age.

The two-report overlap reproduction, computed badge colors, directional rings and selected-card behavior across refresh are recorded in the [fleet verification](fleet.md). The [layout checks](layout-checks.md) cover live hit areas, long stop names, landscape, 320 px, tablet and enlarged type.

## Public v29 checks

The published application was `c543066`. Both phone comparisons use the original 7 December v26 captures taken before the redesign. The v29 test used the same comparison states. The image pairs above now show public v30 on the right. For the search pair, both runs started from the scheduled 500-D view and typed Anjanapura RTO Office with 393 × 510 px available. The selected-stop pair restored the same Central Silk Board ID on the same Hebbala-bound pattern at 393 × 851. Public desktop and phone screenshots contain original provider attribution. In the v29 desktop citywide capture, the app displayed a partial map-loading notice. Markers, map interaction and timetable search remained usable. The warning does not identify the specific resource affected. [Public Site](https://nagar-yatri.beigemotor3.chatgpt.site) · [v29 source](https://github.com/shubhfolio565/nagar-yatri/commit/c543066)

| Public acceptance check | Desktop WebGL | Phone Canvas |
|---|---|---|
| Search, switch, and reselect | Both 215-B directions found; KR Market, 24 stops and Anjanapura RTO Office restored | Same, including search with simulated keyboard space |
| Copy and open a link in a fresh context | Exact selection restored as 500-D, Hebbala, Bellanduru City Light Appartment | Same exact route, direction and stop; invalid route returned to working search |
| Genuine feed integration | 3,426 reports, 519 in view, 1,717 recent and 1,880 route-assigned on the tested sample; 108 markers and groups rendered | The mode-specific badge and fixture checks are documented in fleet.md |
| Demo outage at selected stop | Two purple markers → unavailable/zero → two in 5.1 s. Longitude 77.67394 E, latitude 12.92493 N, zoom 16 and pixel (448, 378) stayed constant through all three reads. | Two purple demo markers, zero during unavailable state, then two in 5.4 s. Stop `SjGqOTi0`, both pixel coordinates (197, 207), direction and 36-stop list remained the same |

The demonstration outage uses the published synthetic API. The empty, stale, unknown and ambiguous reports used in targeted fixture tests are intentionally distinct from the genuine live sample. Physical-location and Android keyboard behavior remain unverified.

## Public v30 checks

The existing Site published application `35665697465d4e51bc29b02baa5dba5e8b7d20ff` on 8 December 2026 at 07:42 IST. Fresh Chromium sessions tested the public URL after its application script matched the release. The homepage and 17 JavaScript, CSS, style, icon and timetable assets matched the release byte for byte. The demo API also returned an available response. [Public Site](https://nagar-yatri.beigemotor3.chatgpt.site/) · [Application source](https://github.com/shubhfolio565/nagar-yatri/commit/35665697465d4e51bc29b02baa5dba5e8b7d20ff)

| Evidence | Action | Public result |
|---|---|---|
| Genuine citywide feed, desktop WebGL | Open the citywide map and inspect the fleet counts | 3,984 vehicle reports, 777 in view, 683 with a fix within 90 seconds and 2,871 route-assigned. The renderer displayed 124 markers and groups. One desktop capture showed a partial tile-loading warning. Streets, fleet markers and search rendered. |
| Timetable, desktop WebGL and touch-sized Canvas | Find Anjanapura RTO Office, inspect both 215-B directions, switch to KR Market and reselect the stop | Both showed the 24-stop direction and the selected stop. The phone search used a 393 × 510 px viewport to model keyboard space. |
| Public share link, both profiles | Copy Bellanduru City Light Appartment on Hebbala-bound 500-D, open in a fresh context, then open a retired route link | Reopened the exact direction, stop and 36-stop list. The expired link led back to a working search. |
| Public demo outage, both renderers | Zoom, select Bellanduru and simulate an outage | Two purple markers cleared and two returned after 5.4 s on desktop and 5.3 s on phone. Direction and stop stayed selected. Desktop held 77.67394° E, 12.92493° N at zoom 16 with the pin at (448, 378). Canvas held the pin at (197, 207). |
| Controlled reports, both renderers | Choose a 362-C pattern, change its fix timestamp, choose a peer and exit. Select two reports at one coordinate, then exercise empty, outage and recovery states. | The valid chosen pattern persisted on refresh, both overlapping buses could be selected, and dismissal restored focus. |
| Controlled colors, both renderers | Read computed fills for 25, V-500D, KIA-8, 500-D, MF-42, KBS-1 and G-1, then compare the key | All seven route badges and all five key swatches passed, including purple 500-D and green V-500D. |
| Keyboard and failures, 393 × 510 px | Abort the first timetable download, retry, select results from the keyboard and exercise link recovery and browser history | The public keyboard recovery suite passed. |
| Repository data and tests | Run the 17 Node tests, five Python tests and citywide integrity check | All passed. The 9,350 patterns and 10,165 stops matched the baseline with zero broken references or invalid coordinates. |

The responsive matrix also covered 320 px, landscape, tablet, doubled type and reduced motion during the redesign. Physical GPS, native Android keyboard behavior, on-road fleet accuracy and boarding access were outside these browser checks. [Layout measurements](layout-checks.md)
