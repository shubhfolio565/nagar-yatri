# Comparing trips in Nagar Yatri

[Open the map](https://nagar-yatri.beigemotor3.chatgpt.site/) · [Fare evidence](../fares.md) · [Illustrated map](../illustrated/DESIGN.md) · [Handoff](../../PROJECT_CONTEXT.md)

**Journey release · Site v39** · 15 December 2026 · [`da113ae`](https://github.com/shubhfolio565/nagar-yatri/commit/da113ae3aeb09eea1011fe167e3dbfa15269bd63)

The [subsequent street-zoom release](../illustrated/README.md#street-zoom) shipped as **v40** from [`3dc4bfa`](https://github.com/shubhfolio565/nagar-yatri/commit/3dc4bfab8d310239c5abaf0e11fe2167b56e688a). It builds on the journey release. These comparison shots document v39. The linked zoom gallery shows the later close-up changes.

**Try Hebbala to Central Silk Board.** Open **Plan trip**, enter each stop and select **Find buses**. Check the direction and price on 500-D. **Show route** puts the boarding and exit points on the map. **View stops** shows only the ridden portion of the timetable. **Back to trips** keeps both endpoints and the alternatives.

## Before and after

The first pair shows the public Site with the actual provider feed on 15 December 2026. The desktop captured 275 recent GPS fixes across 5,128 reports. A later phone check had 113 within 90 seconds. Opening Buses shows when the app last checked. Selecting a bus shows the age of that individual GPS observation. Each image was taken without replacing app files or bus data. Report counts, ages and positions change with each feed check.

| Desktop | Phone |
| --- | --- |
| ![Live city map with search and a compact Buses control](live-desktop.jpg) | ![Public phone view on the illustrated map](live-phone.jpg) |

### Starting point at the beginning of the review

The opening comparison below starts with the original v37 toolbar and visible mode button, captured before any changes. It includes the other editor’s contributions to v38. The next table isolates this release from v38.

| Start of review · v37 | Completed review · v39 |
| --- | --- |
| ![Earlier desktop map with display controls and fleet counts](initial-desktop.jpg) | ![Desktop search and compact fleet control](after/home.jpg) |
| ![Earlier phone map with camera controls](initial-phone.jpg) | ![Search, Plan trip and Map tools on a phone](after/phone.jpg) |

### Same cameras and actions

Both comparison tables use a controlled set of seven browser-only reports including a 500-D and a pair at nearby coordinates. The street and search views use the same centre, zoom, pitch, bearing and viewport for each pair. Opening a trip lets each version fit its own route. These images are interaction examples and do not identify an actual vehicle, trip in progress or arrival. All routes, timetables and shapes come from the app. No test reports are in the Site.

| Public v38 | Published journey update |
| --- | --- |
| ![Original desktop overview](before/home.jpg) | ![Shorter fleet control and simplified desktop search](after/home.jpg) |
| ![City overview before](before/city.jpg) | ![City overview after](after/city.jpg) |
| ![Street and rooftops before](before/street.jpg) | ![Street and rooftops after](after/street.jpg) |
| ![Phone before](before/phone.jpg) | ![Phone with compact Buses access](after/phone.jpg) |
| ![500-D search before](before/search.jpg) | ![500-D grouped search and More matches](after/search.jpg) |
| ![Following a report before](before/follow.jpg) | ![Following a report with GPS age and Bus details](after/follow.jpg) |
| ![Single-leg timetable options](before/plan.jpg) | ![Trip cards with fares, distance and elapsed time](after/plan.jpg) |
| ![Separate full-route view](before/trip.jpg) | ![Boarding and exit stops above the sheet](after/trip.jpg) |

### One change via Corporation

The connection test uses a fixed search time of 18:00 IST on 15 December 2026 with the paired public timetable and no live reports. The first viable G-6 FLYOVER and O EXP-KBS3A connection in this example is the next morning.

| Compare | Ride | 320 px, 200% text |
| --- | --- | --- |
| ![Choose a one-change trip](connections.jpg) | ![Both legs, three stops and the wait](transfer.jpg) | ![Labels avoid the controls in the small viewport](small.jpg) |

![Two ridden segments and transfer in the desktop map](transfer-desktop.jpg)

### Permanent bus mark

These are Chromium renders of the actual SVG and ICO on light and dark backgrounds. The v38 bus remains the header, tab and fallback mark. The live verification reloads the Site and fetches both linked assets.

| Earlier v37 | Shared v38 mark retained in this release |
| --- | --- |
| ![Old bus artwork](before-icons.png) | ![Current illustrated bus at 16, 32 and 48 pixels](after-icons.png) |

[Map tools](tools.jpg) · [Reports, time checked and refresh](reports.jpg)

## Design review

The starting point for the planner was [v37](../illustrated/README.md). During this pass another editor published [v38](../illustrated/README.md#public-v38). We captured that release again and kept its artwork, shared bus icon, route palette, camera gestures, default 47° view, automatic fallback, Bus details disclosure and explicit test mode. The comparison below uses the immediate predecessor, v38. The tab-size comparison also includes the earlier v37 icon.

This was an expert walkthrough with repeatable browser checks. No passenger interviews were conducted. The [Tiny BLR reference](https://tiny-blr.notacp.workers.dev/) uses the miniature city as the primary surface. The strongest cues here were a light frame around the map, restrained colour, human-scale street details and a clear way past the introduction.

| Rider task | Friction found | Decision |
| --- | --- | --- |
| Open the map | A large report count, refresh button and clock compete with search. The count can look like the number of buses arriving. | Retain the skippable illustration, route search and Plan trip. Put count, time checked and refresh inside Buses. Surface delayed or unavailable feed status on the map. |
| Navigate the map | Always-visible rotation, display mode and filter controls used scarce phone space in v37. | Preserve v38 Map tools, clouds, rotate, reset, locate, labels, accessible attribution and zoom. No mode button. WebGL failure opens Canvas. A missing model module keeps lightweight selectable buses. |
| Find a route or stop | Duplicates bury different directions. Back can lose the query. | Start with four distinct matches and More matches when needed. Keep direction hints for like-named stops, other variants in Direction, and restore the query on Back. |
| Inspect a report | A bus identifier can displace the destination. The old secondary Show all buses action repeated Close. | Keep the route, direction, GPS age and Follow bus first. Move pattern and stop metadata inside Bus details. Keep the overlap picker, last known report warnings, timetable, route exploration and keyboard focus return. Close restores the map. |
| Check stops and share | Test controls have no rider value. A trip segment can be mistaken for an entire route. | Preserve stop links, direction change, boarding side hints, full timetable, route visibility and share feedback. Retain outage testing only in the fixture view. Label the full-route action separately. |
| Enter a journey | Riders may know a place but not its platform. A denied location request can block progress. | Match parts of stop names, show serving routes in suggestions and separate distant namesakes. Offer nearby stops on request. Let riders choose the actual stop, edit either end, swap, or type after denial. |
| Compare journeys | A list of route patterns made riders add up two timetables. | Show up to three choices with badges, direction, change stop, scheduled span, distance and estimated fare. Open more choices on demand. Keep recent GPS reports separate from scheduled journeys. |
| Travel | Viewing one full route hid the other bus and implied riding beyond the destination. | Fit only the ridden sections and label Board, Change and Get off. Keep the wait in the timeline. Offer stop-by-stop times, individual tickets and data notes on demand. |

## What the numbers mean

- **Time.** The calendar uses Asia/Kolkata. A GTFS time past 24:00 stays attached to its service day. Elapsed time runs from boarding to the final exit, includes the wait at the change stop and excludes waiting before boarding. Durations round up to a whole minute. Displayed clocks omit seconds. These are scheduled times, sometimes interpolated. Live arrivals are unavailable.
- **Distance.** Match stops in order to the supplied shape, minimising squared projection error. Reject a match if a stop is over 200 m from its projection or the order is impossible. Clip at the boarding and exit projections, add the spherical distances between successive vertices and round the combined length once. Missing geometry leaves a gap. No straight line replaces it.
- **Price.** [Reclaim City / Vonter](../fares.md) provides route-specific zone pairs. Estimates use one adult single per leg. If any leg is unpriced the total reads **Fare unavailable**. A priced leg can still be inspected. The operator may collect a different amount. The source does not establish passes, concessions or current on-board prices.
- **Scope.** The planner uses stop names from this catalogue, not arbitrary addresses. Nearby suggestions ask riders to choose a stop within 2 km, measured in a straight line to the nearest matching platform. Same-name platforms more than 800 m apart are separated. The planner searches direct patterns first and then same-platform changes when no suitable direct service is found. It checks a limited batch at a time and allows 5–120 minutes between buses. Suggestions can miss faster journeys. Check boarding signs, transfer time and the next departure before travel.

## Two checked examples

| Journey | Evidence from the imported calendar, fare zones and shapes |
| --- | --- |
| Hebbala to Central Silk Board | 500-D, pattern 1216, stop positions 0–35. Matched ride 32,958 m, displayed as 33.0 km. Estimated ₹40. |
| Kengeri Railway Station to Attibele | On 16 December 2026, G-6 FLYOVER (1823) runs from 07:04:52 to 07:46:42 at Corporation. O EXP-KBS3A (8860) departs that same platform at 08:02:31 and reaches Attibele at 09:25:31. The 15 min 49 s transfer is inside the 2 h 20 min 39 s journey. The two ridden distances total 48.1 km. Separate adult tickets of ₹38 and ₹69 give an estimated ₹107. |

## Checks to repeat

Run [the existing project checks](../illustrated/README.md#reproduce-the-checks) and the commands below. Browser fixtures stay under tests. They are never packaged in the public Site.

```sh
url=https://nagar-yatri.beigemotor3.chatgpt.site/
python tests/plan_connections.py "$url" --output /tmp/ride-webgl
python tests/plan_connections.py "$url" --canvas --output /tmp/ride-canvas
python tests/bus_focus.py "$url"
python tests/bus_focus.py "$url" --canvas
python tests/radar_overlap.py "$url" /tmp/overlap
python tests/radar_overlap.py "$url" /tmp/overlap-canvas --canvas
python tests/search_recovery.py "$url"
```

The connection test fixes the clock to 15 December 2026 at 18:00 IST to make the next scheduled service reproducible. Replace the sample cases when importing a new feed. The launch, search, directions, outage and overlap tests use controlled conditions. Phone checks use touch emulation and resized viewports in Chromium. Real GPS accuracy, keyboard behaviour on iOS, performance on a low-memory Android phone and outdoor legibility need field checks.

## Further opportunities in rider priority order

1. **Confirm the boarding side at busy junctions.** Validate platform names and safe crossings in person at Hebbala, Silk Board and Corporation. Measure how often first-time riders choose the opposite side.
2. **Close fare gaps.** Compare the imported stage rules with a dated BMTC tariff and sample tickets by service class. Retain the unavailable state until each missing pair is supported.
3. **Improve transfers.** Check walking paths, crossing times and accessibility between different platforms. Use that evidence to support changes beyond one shared platform.
4. **Check real-device readability.** Try the map in sunlight on low-cost phones and test Kannada stop aliases with local riders before changing labels.
