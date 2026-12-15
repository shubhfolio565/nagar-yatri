# Nagar Yatri · A simpler Bengaluru bus map

**Editor handoff · 15 December 2026** · [Live Site](https://nagar-yatri.beigemotor3.chatgpt.site/) · [Map and bus controls](illustrated/README.md#map-and-bus-controls) · [Art direction](illustrated/DESIGN.md) · [Project history](../PROJECT_CONTEXT.md)

A rider should be able to answer four questions quickly. **Which bus do I take? Where do I board? How long will it take? What will I pay?** Show the journey on the map and let the rider open the details they need.

## Published v41 · 15 December 2026

Keep the [Bengaluru daylight cycle](light/README.md), vivid daytime greenery and water, golden evening, lit windows and street lamps. Let the light follow the season automatically. Check the loading screen, search, route details and planner at both noon and night. Keep family colours, fares and live reports independent of the time-of-day styling.

## Published v39 and v40 · 15 December 2026

See the [matched before-and-after screenshots](simple/README.md#before-and-after). Read the [walkthrough and test cases](simple/README.md), [source and coverage notes](fares.md) and [verified release record](../PROJECT_CONTEXT.md) before editing. The v39 journey planner builds on the shared v38 city and bus artwork. The [v40 street-zoom update](illustrated/README.md#street-zoom) preserves these features and improves bus labels and touch targets. The planner now shows the full trip and handles missing data. The criteria below remain regression checks.

## Copy this prompt

```text
Act as a senior product designer and frontend engineer for Nagar Yatri.
Work in https://github.com/shubhfolio565/nagar-yatri on the existing Site
https://nagar-yatri.beigemotor3.chatgpt.site/. Read AGENTS.md,
PROJECT_CONTEXT.md and docs/UI_BRIEF.md on the latest main. Check the live
version and other editors’ changes before editing.

Try the app as a first-time bus rider on a phone and desktop. Audit every
screen and interaction. Fix the most confusing steps, remove redundant
controls and put secondary details behind a tap. Keep the illustrated city,
skippable intro and full-screen live map. Keep 3D as the default, the mode switch
hidden and automatic fallback available for unsupported devices.

Test Plan trip from A to B. Preserve useful choices with route numbers,
changes, scheduled journey time, kilometres and fare in ₹. Selecting one
trip should show all its legs, boarding, changes and exit on the map.
Read docs/fares.md. Verify the feed date, fare zones, direction and stop order.
Keep prices marked as estimates and all missing data explicit.

Reuse the shared header and favicon bus, route colours, marker shapes
and selection states. Follow docs/illustrated/DESIGN.md for art direction.
Use plain language and one clear primary action per step.

Implement and test the improvements using the checks in docs/UI_BRIEF.md.
Share matched screenshots, what you simplified and any remaining limits.
Rank further opportunities by rider benefit. Coordinate one reviewed
release to the same Site, preserve its audience, push to GitHub and update
the handoff with the verified commit and version.
```

## Progress since v37

[Site v37](illustrated/README.md) was the initial baseline. The [v38 release](illustrated/README.md#public-v38) supplied the new artwork and controls during the journey review. Check [the handoff](../PROJECT_CONTEXT.md) for the latest deployment.

| Area | Current implementation | Remaining work |
| --- | --- | --- |
| Map | Skippable illustrated bus intro, 47° city view, textured streets, trees, detailed buildings, optional clouds, Map tools, flat gesture and Canvas fallback | Check reset and gestures on a physical phone. |
| Finding a bus | Search with query restoration, a compact Buses button, GPS age, Follow bus, directions, stop lists, sharing and timetables. | Test comprehension of the feed check time and each vehicle’s last fix with first-time passengers. |
| Plan trip | Nearby stops on request, swap, service day, direct and one-change comparisons, ride distance, scheduled elapsed time, adult fare estimates and a whole-trip map. | Verify boarding sides and ticket stages with BMTC. Test walking links only when reliable crossing data is available. |
| Identity | The tab and header share one illustrated bus. Badges, vehicles and route lines use shared colours. | Verify the favicon on installed devices and legibility in daylight. |

The [v37 comparison](illustrated/README.md#same-street-same-camera) covers Cubbon Park, UB City, residential streets, a selected 500-D and the phone planner. The release passed WebGL and Canvas journey checks, tile recovery, location denial, missing headings, stale reports and overlapping buses. Phone and keyboard checks used Chromium emulation. Real-device performance, outdoor legibility and GPS accuracy still need field checks.

## 1. Simplify every screen

For each control, ask what decision it helps the rider make **right now**. Keep it visible if it helps, move it to the relevant detail view if it helps later, and remove it if it duplicates another action. Record any removed behaviour and why.

| Moment | Show first | Reveal when requested |
| --- | --- | --- |
| Open the map | Search routes or stops, **Plan trip**, locate and zoom. Use a short status when data is late or unavailable. | Fleet counts, refresh, detailed freshness, map key, labels, rotation, reset and cloud preferences. Keep attribution reachable. |
| Search | A few matches with route number, direction or stop locality. Keep the typed query on Back. | More matches, other directions and full stop lists. |
| Tap a bus | Route, destination if known, age of the last GPS fix and **Follow bus**. Give overlapping reports a short picker. | Vehicle ID, service type, timetable, sharing and technical details. |
| Plan a trip | From, To, swap and **Find buses**. | Date, alternate services and detailed timings. |
| Choose a trip | Highlight the journey, show where to board and get off, and offer **View stops**. | Full itinerary, transfer instructions, fare source and schedule notes. |

Keep the map full screen. Avoid a permanent sidebar, top strip or statistics panel. Remove duplicate labels and take demo controls and outage simulation out of the normal rider flow. Retain a separate way to test those states. Keep errors actionable and never make old reports look current.

Use 3D on capable devices. Keep the visible mode switch out of the interface. Reset should restore the illustrated view. Keep the map usable automatically if WebGL fails, and keep lightweight selectable buses if Three.js fails. Respect reduced motion.

## 2. Make A-to-B planning useful

1. **Choose endpoints.** Start with the existing stop index. Let riders search by place or use their location where reliable matching is available. Confirm the actual boarding and exit stops, distinguish similar names and allow manual entry after location denial. Keep swap easy to reach.
2. **Compare a few trips.** Start with up to three distinct, feasible choices and a **More options** action. Show route and direction, direct or one change, scheduled duration, ride distance and fare. Group duplicate patterns. Explain a change by naming the stop and next bus. Let riders edit either endpoint without losing the other.
3. **Show the route on selection.** Fit the whole journey in the visible map above the phone sheet. Highlight only the portions travelled, with **Board**, **Change** and **Get off** markers. Keep unrelated vehicles and lines quiet. Back restores the choices and inputs. Closing returns to a useful map view.

A compact result could read as follows. Bracketed values are placeholders for real data.

```text
500-D toward Central Silk Board · Direct
[duration] min scheduled · [distance] km · ₹[fare]
Board at Hebbala                         Show route
```

| Value | How to calculate it | When evidence is missing |
| --- | --- | --- |
| Fare | Verify a current BMTC fare table or authorised source, its effective date, service class and applicable stages. Check each leg and transfer rules before summing. Document the source. | Show **Fare unavailable**. Only show **Estimated fare** with a defensible published method. Never infer price from route colour or a guessed rate per kilometre. |
| Time | Use the chosen service date and scheduled first boarding to final exit in IST. Include transfer waits and handle midnight. Separate any wait before boarding. | Show **Time unavailable** if the connection cannot be verified. Keep scheduled times distinct from live arrival predictions. |
| Distance | Sum the matched route geometry between the ordered boarding and exit stops for each leg. Respect direction, loops and repeated stops. Round the total to a useful precision. | Omit unknown kilometres or show **Distance unavailable**. Never substitute straight-line distance, the entire route length or an invented map line. |

Keep the rest of a valid trip usable when one value is unavailable. Where no service fits, explain whether the stops are ambiguous, the schedule is missing or no direct or one-change journey was found. Offer a relevant next step.

## 3. Keep one visual identity

- **Favicon.** Simplify the illustrated header bus into one recognisable mark. Use the same silhouette and colours in the header, browser tab and icon fallbacks. Replace the old SVG and ICO together. Check 16, 32 and 48 px on light and dark tabs and after reload. Keep one source asset and reuse it across releases.
- **Map symbols.** Review the legacy bright blue dots, bus bodies, numbered groups, stops, location dot, route lines, badges, selected rings and map key together. Give each a distinct shape, label or outline. A grouped count, a single bus and the rider’s location must be distinguishable without colour. Keep route-family and status meanings consistent across map, search, planner, details and fallback.
- **Colour and spacing.** Start with warm paper `#FFFBF3`, dark ink `#283B43` and deep blue `#315F80`. Keep the ochre ground, sage parks, grey-blue roads and sparse gulmohar accents. Use 8 px spacing, 16 px body and input text, 44 px targets, visible focus and at least 4.5:1 contrast for regular text. Check contrast against the rendered map.
- **Artwork.** Keep the bus easier to spot than the street details. Preserve anchored textures, clear streets, restrained shadows and decorative clouds. [Tiny BLR](https://tiny-blr.notacp.workers.dev/) informed the visual style. [The illustrated map brief](illustrated/DESIGN.md) documents the palette and geometry.

## Where to start

| Work | Files |
| --- | --- |
| Search, controls, sheets and icon | `dist/index.html`, `dist/city.css`, `dist/map-ui.css`, `dist/fleet-ui.css`, `dist/vendor/ny-bus.svg`, `dist/favicon.ico` |
| Planning, route geometry and schedules | `dist/journeys.js`, `dist/app.js`, `scripts/build_schedules.py`, `scripts/import_gtfs.py` |
| Live markers, grouping and fallback | `dist/radar.js`, `dist/route-badges.js`, `dist/city.js`, `dist/streets.js`, `dist/canvas-map.mjs` |
| Illustrated city | `dist/architecture.js`, `dist/landscape.js`, `dist/groves.js`, `dist/atmosphere.js` |

Reuse the existing map stack, feeds and attribution. Keep the app free of paid API requirements. Preserve the distinction between the time the feed was checked and the age of an individual fix. Never invent GPS positions, headings, movement, weather or arrivals.

## Release checks · repeat before the next publication

- [x] Compare the same map cameras before and after. Include a busy overview, a street, search results, a selected bus, a planned trip and the favicon at tab size. Explain what was removed, moved or kept.
- [x] Try desktop, 390 × 844, 320 px width, short landscape, 200% text and the phone keyboard. Verify focus order, safe areas, touch targets, visible attribution and a selected bus clear of the sheet.
- [x] Search 500-D, follow a report, inspect its timetable and close it. Switch 215-B direction. Test stale, missing and overlapping reports, location denial, interrupted tiles, reduced motion and recovery.
- [x] Plan Hebbala to Central Silk Board, swap endpoints and verify the selected route. Try Kengeri Railway Station to Attibele via Corporation if the current schedule permits. Check every leg, transfer wait, fare basis and distance against sources. Cover missing fares, missing shapes, repeated stops, midnight and no service.
- [x] Re-run the updated camera checks in `tests/city_trip.py` and `tests/street_scene.py`. Prove the switch is absent, 3D opens by default, reset works and automatic fallback remains usable. Run the [existing checks](illustrated/README.md#reproduce-the-checks) and add tests for fare, time and distance. Keep fixtures out of production.
- [x] Reconcile concurrent changes, verify the deployed build on the existing public URL and update [PROJECT_CONTEXT.md](../PROJECT_CONTEXT.md) with evidence, limits, remaining work, application commit and Site version.

The checks above describe Chromium desktop and phone emulation, including a keyboard-sized viewport. Physical phones, live fare confirmation and in-person platform wayfinding are pending. See the [prioritised field checks](simple/README.md#further-opportunities-in-rider-priority-order).
