# Nagar Yatri · Illustrated Bengaluru

Use this shared design brief when editing the [Bengaluru bus map](https://nagar-yatri.beigemotor3.chatgpt.site/). Paste the prompt below into a fresh editor chat. For a visual baseline see [the street and phone examples](https://github.com/shubhfolio565/nagar-yatri/blob/main/docs/illustrated/README.md#map-and-bus-controls). The [journey-planning brief](https://github.com/shubhfolio565/nagar-yatri/blob/main/docs/UI_BRIEF.md) covers the next feature work separately.

## Copy this prompt

```text
Work on the existing Nagar Yatri app at
https://github.com/shubhfolio565/nagar-yatri. Read AGENTS.md, PROJECT_CONTEXT.md and
docs/illustrated/DESIGN.md. Check the latest main branch, active changes and the
current site at https://nagar-yatri.beigemotor3.chatgpt.site/ before editing.
Preserve other contributors’ work.

Keep a three-dimensional Bengaluru at every screen size. Use Apple’s published
city examples for the hierarchy of streets, landmarks and controls. See
https://www.apple.com/newsroom/2021/09/apple-maps-introduces-new-ways-to-explore-major-cities-in-3d/
and docs/illustrated/zoom-checks.md. The rider should notice the bus first,
the street second and the little details as they zoom in. Keep the original art,
local daylight and legible route colours.

Use pale blue-grey ground, fresh green parks, clear blue lakes, grey-blue
roads with fine ivory lane marks, clusters of leafy trees with occasional red-orange
blossoms, and soft directional shadows. Give buildings thin ink edges, shaded walls,
varied roofs and restrained rooftop details. Give tall buildings visible floors,
recessed windows, balconies or ledges and readable rooflines. Keep the streets
visible. Use subtle drifting cloud edges, light paper texture and smooth,
interruptible movement. Keep text, controls and live markers crisp. Use cool white
panels, dark ink type, a restrained blue action colour and consistent spacing. Keep
the map full screen, with floating search, trip planning, status and compact map
controls. Default to the 47° illustrated view. Keep secondary controls under Map
tools. Maintain at least 25° pitch. On devices without WebGL use the lightweight
oblique building and bus projections. Keep the
opening screen free of a mode switch. At sunset let street lamps and warm windows
come on gradually. Keep the indigo night palette and aqua actions in sync with
Bengaluru’s sunlight. Leave bus routes readable over every surface.

Keep the existing bus data and attribution. Grow individual buses gradually above zoom 18. Cap their size on small screens
and leave a gap between the roof and the route badge. Keep route colours consistent across
badges, bus models, lines, stops and the map key. Let riders see the selected route,
destination, fix age and Follow bus before less-used details. Never invent movement,
GPS fixes, routes, arrivals or weather. Preserve search, selection, Follow bus, stop
lists, directions, schedules, freshness, location and failure states. Reuse
MapLibre, Three.js and GSAP. Keep the map free of paid API requirements. Check the
visual and functional criteria in the brief, show before and after evidence and
document any limits. Update the project handoff. Work on your assigned scope and
coordinate one reviewed release to the existing site.
```

## What makes the reference feel calm · updated 26 December 2026

The reference uses a narrow range of tones across large surfaces. Small marks carry the detail. In the original Nagar Yatri comparison, identical pale walls and broad flat lawns compete with dark pavement and stark white road edges. Soften the pavement, vary neighbouring surfaces and reserve high contrast for decisions riders need to make. Keep Bengaluru’s actual geography. Airport runways, aircraft, tracking controls and decorative traffic have no role on a bus map.

### Daylight and evening · 26 December 2026

See [the light study](../light/README.md) for the seasonal clock, street lamps, stable window patterns and rendering limits. This update replaces the earlier ochre ground and amber actions. Preserve warm late-afternoon light and gradual dusk. At night use indigo land (`#19223B`), deep green parks (`#193E3F`), dark blue water (`#0E3653`), light text over navy controls (`#152039`) and an aqua primary action (`#71E5D6`). Keep the service families unchanged across lighting conditions. Lamps are decorative and should never be used to assess a walking route.

### Daytime palette guide

These are approximate starting colours derived from the reference and comparison renders. Judge the final pixels after lighting, materials and transparency.

| Surface | Suggested colours | Application |
| --- | --- | --- |
| Ground | `#E7EFEF` `#E2EDEE` `#D8E5ED` | Irregular tonal washes, sparse grass flecks, delicate edges. Avoid a repeating checkerboard. |
| Meadows and canopies | `#A1E1AC` `#8BDAA2` `#69BF97` | Leave clearings. Vary crown size and altitude. Keep playing fields and carriageways open. |
| Flowers and clay | `#E5683C` `#C98461` | Sparse gulmohar accents and occasional terracotta roofs. |
| Streets | `#657C94` `#96A9B9` `#FFFFFF` | Thin darker casing, soft dashes on major roads, quiet side streets. |
| Walls and roofs | `#F6F2E8` `#D0E0E8` `#BFDAD8` | Pale plaster, occasional terracotta roofs, thin slate edges, blue-grey glazing. |
| Water | `#63C6EE` | Calm lakes with clear, accurate shorelines. |
| Controls | `#FCFDFF` `#132F49` `#075ACA` | White surfaces, navy text and a cobalt primary action. Preserve route-family colours and the status meanings. |

### Draw at three distances

- **City overview.** Prioritise legible bus groups, selected routes, lakes and major roads. Fade fine decoration and individual windows. Keep route numbers available. Keep the centre clear.
- **Neighbourhood.** Use a gently tilted default camera, approximately 47 degrees. Show roof silhouettes, varied tree clusters and road hierarchy. Limit non-transit labels and keep the current bus distinguishable in dense streets.
- **Street level.** Follow real mapped footprints and courtyards. Add sill lines, sunlit coping, shaded strips, modest roof equipment, varied panes and occasional terracotta roofs. Compress excessive tower heights for legibility. Avoid floating windows, flickering surfaces, facades through roofs, duplicate tile edges and shadows crossing the UI.

All extra vegetation, roof details, terrain washes, windows, cloud cover and compressed heights are decorative. Avoid suggesting actual property boundaries, live weather or measured building detail. Use deterministic placement so details stay anchored during pan, zoom and rotation. Apply texture below interactive labels. Respect reduced motion and the cloud visibility control.

### Bus size at street level

Keep the opening bus scale. From zoom 18 through 22, enlarge individual models as the streets widen. Cap the side-on body at about 128 CSS pixels on desktop and 98 on a 390 px phone, with extra room for controls in short landscape views. These are screen symbols. They do not represent measured vehicle length, lane position or GPS precision.

Keep the contact point between the axles fixed to the display point. Preserve the original report and use [conservative alignment](zoom-checks.md#position-rules) only with a clear road match. Size the 3D mesh, fallback canvas, touch area and selection ring together. Preserve at least a 44 px target. Project the roof using camera pitch and heading, then leave a clear gap to the route badge. Keep its text size steady. If a short sheet leaves limited headroom, allow the selected label below the bus. Keep group markers compact and provide access to the individual reports through the picker.

Use the [matched 365-J views](README.md#street-zoom) to judge changes. Cover a diagonal road, a turning camera, taps near each end, short screens, two reports close together and the missing Three.js case in `tests/bus_zoom.py`.

## Interface and interaction

- Use an 8 px spacing rhythm with 4 px adjustments, 12–16 px panel padding and comfortable margins from safe areas. Align icon centres and input baselines. Aim for 44 px touch targets, 16 px body and input text, clear focus and at least 4.5 to 1 contrast for regular text.
- Keep the initial screen map-first. Place floating search and Plan trip at the upper left, a compact fleet count and freshness indicator, and location and zoom on the right. Keep labels, rotation, reset, filters and cloud preferences inside **Map tools** at the lower left. Keep attribution visible. Avoid a permanent sidebar or top strip.
- On phones, keep search and status compact. Detail sheets must leave the selected bus visible, keep close and expand controls accessible, and scroll long stop lists independently. Check the on-screen keyboard and large text.
- A bus tap selects the correct report and route when known. Show heading only if known. Keep direction, stop sequence and scheduled timings distinct from live information. Handle overlapping buses, unknown assignments and stale positions. Closing returns to useful map context.
- Smooth movement only between compatible recent fixes. Stop at the last report. Keep the time of checking separate from the GPS age. Do not label scheduled times as live ETAs. Preserve location permission handling, outage messaging, camera gestures, Canvas fallback and reduced motion.

Use the shared badge definitions in `dist/route-badges.js`. The route number must remain readable without colour. Other routes use blue `#075ACA`, V uses green `#247054`, KIA uses teal `#096883`, MF and the 500 series use plum `#705291`, and KBS and G use clay `#A34928`. Reserve a blue halo for the rider’s location and a warm outline for selection. Keep a number for clustered reports. A missing assignment should remain explicit.

## Where to work

| Area | Starting points |
| --- | --- |
| Camera, map palette and paper textures | `dist/city.js`, `dist/landscape.js`, `dist/liberty.json` |
| Buildings, vegetation, buses and clouds | `dist/architecture.js`, `dist/streets.js`, `dist/groves.js`, `dist/atmosphere.js` |
| Search, status, sheets and visual system | `dist/index.html`, `dist/city.css`, `dist/map-ui.css`, `dist/fleet-ui.css` |
| Rider behaviour and tests | `dist/app.js`, `dist/radar.js`, `dist/journeys.js`, `tests/` |

The illustration modules shipped in v37. Extend them in place. For parallel edits, assign map artwork, interface styling and rider testing separately. Coordinate changes to shared files. Use GitHub branches and one release owner to avoid publishing over a teammate.

## Evidence to share before sign-off

1. Compare identical centres, pitch, bearing, zoom and viewport before and after. Capture the default view near Cubbon Park, a tower district near UB City and a quieter residential street. Include a selected bus and the phone trip planner. Use the reference as a visual benchmark.
2. Check desktop, 390 × 844, 320 px width, short landscape and larger text. Review spacing, clipping, tap areas, focus order, attribution and controls with each sheet open.
3. Search 500-D, follow a report, switch direction where available, inspect the timetable, close, plan Hebbala to Central Silk Board, swap endpoints, tilt the camera to the 25° minimum and use **Map tools → Reset** to restore the tilted view. Use fixtures for deterministic coverage when the live feed differs. Never ship fixture data.
4. Run the repository tests relevant to the edit. Include WebGL, Canvas, missing Three.js, interrupted tiles, stale or absent GPS, overlapping vehicles, location denial and reduced motion. Check long pans and repeated zooms. Record device limitations honestly.
5. Update PROJECT_CONTEXT.md with the change, evidence, pending checks and release state. Record the verified app commit and site version after publication. Preserve the existing site URL and audience. Keep credentials and private account details out of handoffs and screenshots.
