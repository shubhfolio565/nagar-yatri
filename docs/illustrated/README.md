# Illustrated Bengaluru

[Open Nagar Yatri](https://nagar-yatri.beigemotor3.chatgpt.site/) · [Art direction](DESIGN.md) · [Next feature brief](../UI_BRIEF.md) · [Tiny BLR reference](https://tiny-blr.notacp.workers.dev/)

## 3D bus and map checks · 26 December 2026

[Compare the city overview, neighbourhood, street and maximum zoom](zoom-checks.md). The current design uses fewer labels at a distance and a raised bus with one tap target at street level.

## Street zoom

The following comparison records the previous design from 15 December.

The same 365-J test report near Himagiri appears at zoom 21, 47° pitch and −23° map bearing in both views. These are identical 440 × 330 browser crops from a 1040 × 694 viewport. The report is a controlled fixture. The dashed badge demonstrates an older fix.

| Previous size | Adaptive size |
| --- | --- |
| [![365-J and fixed badge before](zoom/before.png)](zoom/before.png) | [![365-J after with the roof arrow clear](zoom/after.png)](zoom/after.png) |

At zoom 21 the long side of the 3D bus grew from roughly 57 to 101 CSS pixels before camera foreshortening. The route text holds steady. The bus remains anchored to the same GPS coordinate. The selection ring follows the body, while nearby reports can still be chosen from a group.

[390 × 844 phone at maximum zoom](zoom/phone.png) · [Selected bus](zoom/selected.png) · [Design notes](DESIGN.md#bus-size-at-street-level)

## Public v38

The [v38 application](https://github.com/shubhfolio565/nagar-yatri/commit/7bf35af2a57a30919a1e2af6df4d887096c2b2ed) is shown here with the public feed at 18:00 IST on 15 December 2026. The same snapshot showed 50 reports inside the desktop viewport and 20 in the narrower phone viewport. The camera and display size affect the count in view. **Map tools** showed that 346 of 5,167 citywide reports had a GPS fix within 90 seconds at the last check. Use the recent-only filter when this matters. A green status shows the feed is current. Individual bus reports can be much older.

[![Published illustrated map near Cubbon Park](controls/live-desktop.jpg)](controls/live-desktop.jpg)

[Phone layout](controls/live-phone.jpg) · [Freshness and filters](controls/live-freshness.jpg) · [Copy the visual brief](DESIGN.md#copy-this-prompt)

## Map and bus controls

These views use a **test bus** to make the spacing reproducible. Its route, location and freshness are illustrative. This test vehicle is absent from the published app. The desktop captures use a 1280 × 830 viewport. The phone uses 390 × 844 Chromium emulation.

[![Illustrated Cubbon Park, textured ground and compact controls](controls/park.jpg)](controls/park.jpg)

[Inspect the roofs, shadow lines and windows at UB City](controls/towers.jpg) · [Earlier map comparisons](#same-street-same-camera)

| Home | Map tools | Selected bus | Search |
| --- | --- | --- | --- |
| [![Floating search and status](controls/phone.jpg)](controls/phone.jpg) | [![Expandable map settings](controls/tools.jpg)](controls/tools.jpg) | [![First actions on a selected bus](controls/bus.jpg)](controls/bus.jpg) | [![500-D suggestions](controls/search.jpg)](controls/search.jpg) |

The separate mode button and persistent row of map settings are gone. Open **Map tools** for labels, rotation, reset, filters and clouds. Reset restores the tilted view on WebGL. The bus card leads with route, destination when known, GPS age and **Follow bus**. Open **Bus details** for secondary information. The blue location halo marks the rider. A warm ring marks a selection. The header and tab icon share [one bus illustration](controls/icons.png), checked at 16, 32 and 48 px on light and dark backgrounds.

## Published map

The [v37 release](https://github.com/shubhfolio565/nagar-yatri/commit/7d5367b5d00889c50c6e0e4d0b463df9c3630b24) was checked on the existing public Site on 15 December 2026. These three views use the provider feed without any browser overrides. The browser saw 3,176 reports at the time. A number next to a miniature bus groups nearby reports. Check the fleet list to inspect individual vehicles.

[![Live map near Cubbon Park](public-desktop.jpg)](public-desktop.jpg)

[Citywide groups](public-city.jpg) · [390 × 844 phone](public-phone.jpg) · [Matched before and after comparisons](#same-street-same-camera)

## From loading to riding

The opening illustration pairs a Bengaluru bus with Vidhana Soudha and a flowering gulmohar. The text changes as the renderer and stops become available. The map opens when its controls are ready, independently of the vehicle feed. Tap the illustration, choose **Skip intro** or press Escape to dismiss it. Keyboard focus moving to the app also dismisses the screen. A time limit and an independent CSS fallback prevent the screen from covering a stalled map indefinitely.

[![Illustrated loading screen](welcome.jpg)](welcome.jpg)

## Same street, same camera

The left column shows v36. The right column shows the illustrated build. Open either image to inspect the full resolution. Each pair uses the same centre, zoom, 47° pitch and −23° bearing. The v36 camera was adjusted from its usual 51° for comparison. Desktop captures are 1280 × 830 CSS pixels. The phone captures are 390 × 844. Chromium used software WebGL and reduced motion.

The 500-D bus is a controlled test report at the camera centre, independent of the actual route geometry. It was injected by the browser for the comparison. These images do not establish the location or time of any real trip. The clock, check age and scheduled departures can change between captures. The application still requests the original fleet and timetable sources.

| v36 | Illustrated |
| --- | --- |
| [![Cubbon Park before](park-before.jpg)](park-before.jpg) | [![Cubbon Park after](park-after.jpg)](park-after.jpg) |
| [![UB City before](ub-before.jpg)](ub-before.jpg) | [![UB City after](ub-after.jpg)](ub-after.jpg) |
| [![Residential streets before](homes-before.jpg)](homes-before.jpg) | [![Residential streets after](homes-after.jpg)](homes-after.jpg) |
| [![Selected bus before](follow-before.jpg)](follow-before.jpg) | [![Selected bus after](follow-after.jpg)](follow-after.jpg) |
| [![Plan trip before](plan-before.jpg)](plan-before.jpg) | [![Plan trip after](plan-after.jpg)](plan-after.jpg) |

| Scene | Longitude | Latitude | Zoom |
| --- | ---: | ---: | ---: |
| Cubbon Park and planner | 77.5886 | 12.9744 | 16.25 |
| UB City | 77.59668 | 12.97158 | 17.6 |
| Indiranagar neighbourhood | 77.63548 | 12.98024 | 18.05 |
| Following 500-D | 77.5886 | 12.9739 | 16.5 |

## What the reference changed

- **Overview** — The airport scene has a calm centre, low-contrast ground and moving cloud edges. The bus map keeps the centre clear for bus groups and route labels. Ground patterns sit below roads. Fine façades disappear when zooming out. Clouds can be disabled in **Map tools**.
- **Neighbourhood** — The reference separates its paved areas, grass and dry fields with small shifts in colour. Here, warm washes break up clear ground. Grey-blue streets carry thin ivory marks. The park has open areas between clusters of trees. The purple 500-D badge keeps its service colour.
- **Street** — The reference uses thin edges on roofs and small cast shadows. A shared height scale keeps the street visible between towers. Individual footprints determine roof colours and windows. One UB City feature reported a base at 120 metres and a top at 5 metres. Both drawing passes now handle inverted values consistently.
- **Controls** — The single subject of the opening screen, corner controls and quiet panel colours draw on the reference. Search, trip planning, vehicle freshness, following, direction choices and timetables belong to the bus workflow. No aircraft, airport assets or simulated traffic were added.

Buildings use real mapped footprints where available. Heights are compressed. Glazing, roof equipment, paint, planting, markings, shadows and clouds are illustrations. They give no information about weather, property, accessibility or current street conditions. A clipped footprint may retain the simpler base extrusion so it has no false seam at a tile edge. Missing Three.js leaves selectable lightweight buses. A flat camera gesture and the automatic Canvas fallback retain flat streets.

## Reproduce the checks

Run from the repository root with Chromium and Python Playwright installed. Pass the deployed URL or a compatible staged build as the first argument. These tests intercept requests in their own browser sessions.

```sh
node --test tests/*.test.mjs
python -m unittest discover -s tests
python scripts/check_timetable.py
url=https://nagar-yatri.beigemotor3.chatgpt.site/
python tests/startup.py "$url"
python tests/city_trip.py "$url"
python tests/city_trip.py "$url" --canvas
python tests/radar_motion.py "$url"
python tests/street_scene.py "$url"
python tests/bus_zoom.py "$url"
python tests/tile_warning.py "$url"
python tests/map_controls.py "$url"
python tests/map_controls.py "$url" --canvas
python tests/rider_journeys.py "$url" /tmp/nagar-desktop
python tests/rider_journeys.py "$url" /tmp/nagar-phone --phone --canvas
```

Phone checks use Chromium emulation. A resized viewport approximates the space left by a keyboard. This does not measure physical GPS, touch latency, memory consumption or battery use. Check Safari and a low-power Android phone on a real ride before drawing performance conclusions.
