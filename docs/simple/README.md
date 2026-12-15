# Comparing trips in Nagar Yatri

[Open the map](https://nagar-yatri.beigemotor3.chatgpt.site/) · [Fare evidence](../fares.md) · [Illustrated map](../illustrated/DESIGN.md) · [Handoff](../../PROJECT_CONTEXT.md)

**Try Hebbala to Central Silk Board.** Open **Plan trip**, enter each stop and select **Find buses**. Check the direction and price on 500-D. **Show route** puts the boarding and exit points on the map. **View stops** shows only the ridden portion of the timetable. **Back to trips** keeps both endpoints and the alternatives.

## Design review

The starting point was [v37](../illustrated/README.md). During this pass another editor published [v38](../illustrated/README.md#public-v38). We captured that release again and kept its artwork, shared bus icon, route palette, camera gestures, default 47° view, automatic fallback, Bus details disclosure and explicit test mode. The comparison below uses the immediate predecessor, v38. The tab-size comparison also includes the earlier v37 icon.

This was an expert walkthrough with repeatable browser checks. No passenger interviews were conducted. The [Tiny BLR reference](https://tiny-blr.notacp.workers.dev/) uses the moving miniature city as the primary surface. The strongest cues here were a light frame around the map, restrained colour, human-scale street details and a clear way past the introduction.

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
- **Scope.** The planner uses stop names from this catalogue, not arbitrary addresses. Nearby suggestions use straight-line distance to a platform within 2 km and ask for confirmation. Same-name platforms more than 800 m apart are separated. The planner searches direct patterns first and then same-platform changes when no suitable direct service is found. It checks a limited batch at a time and allows 5–120 minutes between buses. A suggested journey is not a guarantee of a connection, a walk between platforms or an exhaustive fastest-path search.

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
