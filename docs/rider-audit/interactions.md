# Boarding, search and returning to the map

Tested 6 December 2026 in Chromium against the public v13 application at `94c6e63` and the release candidate. The paired screenshots use 393 CSS pixels of portrait width at DPR 1. The reduced-height case uses 510 pixels of height; the usual case uses 851. These are touch and keyboard-space simulations on Linux. Physical Android keyboard, sunlight and one-handed reach still need field observation.

### Find the right record

Searching **SI Apartment HSR Layout** with 500-D selected used to produce two identical rows. The two records are about 10 m apart. The candidate adds a serving direction under each duplicate, preferring an example from the active route. Selecting a record shows its serving directions, with that route first. Each result, popup and link keeps its own timetable stop ID.

| Record | Timetable coordinate | 500-D direction | What the rider sees |
|---|---|---|---|
| `paWyHNm1` | 12.91677 N, 77.62942 E | Hebbala | Selected coordinate with a persistent tip and the next scheduled stop, HSR layout 14th Main |
| `c4JvQ68b` | 12.91668 N, 77.62940 E | Central Silk Board | Separate selectable result and its serving trips |
| `qg3wD8Qt` | 12.91803 N, 77.62355 E | Both directions use the same Central Silk Board endpoint | The panel distinguishes the trip starting here from the one ending here |
| `02iHgXGQ` | 12.86477 N, 77.56304 E | Both 215-B directions use the same Anjanapura RTO Office endpoint | Switching toward KR Market retains the pin and shows the next stop; toward Anjanapura the trip ends here |

For a selected pattern the stop list marks the selected row. A shared ID survives a direction switch only if the other pattern includes that exact ID. Otherwise the map fits the new direction and waits for a new stop selection. Four timetable patterns repeat at least one stop ID. For a repeated ID the panel asks riders to check the stop order rather than assigning an ambiguous next stop. Crossing locations, a verified curb and platform assignments need surveyed data. The interface asks riders to check the boarding side and crossing locally.

![Baseline duplicate names and candidate direction hints at the SI Apartment stop](journey-duplicates.jpg)

### Return and share

The v13 application could copy a route and stop link. Selection, map exploration and navigation now work together.

| Rider action | Selection and camera result |
|---|---|
| Select a search result, route direction or stop | A changed selection creates one browser history entry containing the stable pattern/stop URL. Selecting the same item twice creates one entry. |
| Browse an unrelated stop | Clear the unrelated geometry and show serving routes. **Back** in the details panel or browser restores the previous selection. |
| Pan, zoom or close a popup | The active pattern, focused stop ID and pin remain. Panning makes no history entry. **Show stop** returns to that stop and opens its popup. With only a route selected, **Show route** fits the line. |
| Open a saved or shared URL in a fresh tab | Restore its selection without manufacturing earlier navigation. A retired ID leaves a searchable timetable and an English message. |
| Enable Demo fleet, pan, simulate an outage, wait for recovery | Fleet refresh updates vehicle markers and status independently of camera and timetable selection. The toggle is next to its fleet controls in route details, keeping provider attribution clear on the map. |

The original SI Apartment test started with the Hebbala-bound shared link, selected the result toward Central Silk Board, then tapped **Back**. The restored stop was `paWyHNm1`, pattern `5TOdeIPI`, toward Hebbala. **Show stop** recentered WebGL on 77.62942 E, 12.91677 N. The test used a Kannada browser preference and reduced motion.

![Anjanapura after selecting its 215-B arrival pattern](journey-stop.jpg)

### Motion and interruptions

- **Stop selection** creates the popup at the source coordinate, then centers the map at its current scale or street zoom 15, whichever is closer. WebGL uses MapLibre easing and Canvas uses OpenLayers view animation. Durations are application settings of `min(600, round(180 + 0.35 × travel in CSS pixels))` ms. Each renderer determines its own easing curve.
- **Route fit** uses the same travel-based duration, 48 px padding and an upper street zoom of 15. A delayed shape updates the line without refitting after a map pointer, wheel or keyboard interaction. A previous pattern's late response cannot replace a more recent selection.
- **Popup** appears immediately with the map movement. Its optional entrance is a 140 ms ease-out opacity/3 px vertical transition. Both renderers allow dismissal. Dismissing the popup preserves the pin.
- **Reduced motion** skips the application-driven camera duration and popup entrance. User-controlled map gestures remain available. Fleet polling has no camera animation. The 15 s normal and 5 s simulated-outage retry periods are polling settings, independent of the selection transition.

The interrupted-request test held a 215-B shape response, dragged the map, then released the response. WebGL remained at 77.672024 E, 12.995124 N before and after delivery. Tapping **Show route** then fit the route at 77.570535 E, 12.913515 N. Two taps on the same stop left the browser history length at four.

### Reduced screen space

At 393 × 510, the first Anjanapura search result moved from y = 388.95 to 284.61 CSS px. Its hit height grew from 40.19 to 44 px and its width from 356 to 364 px. The map keeps 151.13 px of height versus 210.67 px before. Search results scroll after three single-line 44 px rows. The short-height rules activate only at widths ≤ 700 and heights ≤ 600. The normal portrait map still uses 46% of the main area's height. Route and stop rows, selection controls and the copy button have a 44 px minimum height. Coarse-pointer zoom and popup-close controls have 44 × 44 px targets. When a chosen result is removed from the DOM, focus moves to the selected route summary or first serving option.

![Matched short-height portrait search before and after](journey-search.jpg)

See the release register for published version, hosted test results and the Google reference views.
