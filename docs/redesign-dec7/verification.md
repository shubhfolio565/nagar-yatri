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

The busy-map pair uses the same opening camera and 1280 × 830 desktop viewport. The two public feed samples changed between runs. The count and arrangement of buses therefore cannot measure fleet growth or accuracy. The phone pairs use 393 CSS pixels of width, the same 500-D route state and the Canvas renderer. Search is tested at 510 px of height and boarding at 851 px. The redesign gives the selected stop a separate panel, so equal viewport size leaves a different amount of map available.

![Bengaluru citywide feed before and after the redesign](compare-busy.jpg)

![Anjanapura search with a shortened phone viewport](compare-search.jpg)

![Central Silk Board selected on the Hebbala-bound 500-D](compare-stop.jpg)

## Candidate results

The desktop WebGL end-to-end journey passed both 215-B directions, stop-only and route-direction-stop links in fresh profiles, the retired-stop fallback, Back, keyboard-accessible legend and a valid empty demo response. On panned 500-D, the demo recovered from zero markers to two in 5.6 seconds with no camera, selected-stop or direction change. Explicit recentring put the pin tip within 0.2 CSS px of the center. In a separate phone Canvas test the same 500-D route, Bellanduru selection and 36-stop list survived the simulated outage. The pin remained at (197, 207) throughout, purple markers returned after 5.4 seconds, and their computed fill was rgb(124, 58, 237). The public live feed used by the preview delivered 4,753 reports in one desktop run. The card for an actual 171-G report displayed its bus ID, destination, heading and stale last-fix age.

The two-report overlap reproduction, computed badge colors, directional rings and selected-card behavior across refresh are recorded in the [fleet verification](fleet.md). The [layout checks](layout-checks.md) cover live hit areas, long stop names, landscape, 320 px, tablet and enlarged type.
