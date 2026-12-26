# Bus position and zoom checks

26 December 2026 · Bengaluru

These phone screenshots use **one simulated 500-D** on real map tiles near KR Circle. The test starts with a fix four metres from the road. The API and timetable retain the original coordinates. The model, route badge and tap target share one display point.

### The city view

[Apple’s 3D city examples](https://www.apple.com/newsroom/2021/09/apple-maps-introduces-new-ways-to-explore-major-cities-in-3d/) informed the colour hierarchy. Main roads, lakes and parks help riders orient themselves. Local streets and smaller place names appear nearer the ground. The selected bus gets a blue ring. Route families retain their own colours.

| Before · zoom 12 | Updated · zoom 12 |
| --- | --- |
| ![Old overview with dense street lines](zoom/city-before.jpg) | ![Updated overview with the same test bus](zoom/city.jpg) |

### Following the same report

| City · zoom 12 | Neighbourhood · zoom 16.25 |
| --- | --- |
| ![City overview with a compact route marker](zoom/city.jpg) | ![White-roof bus near KR Circle](zoom/neighbourhood.jpg) |
| **Street · zoom 18.5** | **Close-up · zoom 22** |
| ![Bus on a mapped street and its heading](zoom/street.jpg) | ![Close view of the same bus](zoom/close.jpg) |

[See the selected bus after zooming out and back in](zoom/selected.jpg)

[OpenFreeMap](https://openfreemap.org/) · [OpenMapTiles](https://openmaptiles.org/) · [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)

### Published v45 at three sizes

[Phone · 390 × 844](zoom/public-phone.jpg) · [Tablet · 834 × 1,000](zoom/public-tablet.jpg) · [Desktop · 1,280 × 800](zoom/public-desktop.jpg)

These are daytime captures from the public Site with a 47° camera. Reclaim was offline, so the app withheld expired reports.

### Live night map after recovery

[Phone](zoom/recovered-phone.jpg) · [City overview](zoom/recovered-overview.jpg) · [Tablet](zoom/recovered-tablet.jpg) · [Desktop](zoom/recovered-desktop.jpg)

The live feed had recovered by 20:57 IST. These public screenshots show reported positions, with neighbouring vehicles grouped. Individual reports can be older than the feed. Select a bus and check its fix age before using it for a journey.

## Trying a bus when live positions are unavailable

Open the [separate 500-D test view](https://nagar-yatri.beigemotor3.chatgpt.site/?testFleet=1&route=500-D&id=BMTC%3A547f8d325735&toward=Hebbala&shape=5TOdeIPI) and select **Demo fleet** in the route panel. Scroll inside the panel if needed. Two labelled examples appear on the route. Zoom toward one of them to see the 3D bus. These are simulated reports. [Return to the live map](https://nagar-yatri.beigemotor3.chatgpt.site/) to leave the test.

## How to check the live map

1. Open [Nagar Yatri](https://nagar-yatri.beigemotor3.chatgpt.site/). Open **Buses**, choose **Citywide** and search for a route in service. Select a report with a recent fix. Availability depends on the feed.
2. Use **Follow bus** and zoom in. Check the direction chevron if a heading was supplied. Zoom back out to see route markers and counts. A tap on a count reveals nearby reports or zooms closer.
3. Pan away to stop following. Try **Map tools**, **Rotate** and **Reset**. On a phone expand and collapse the bus card. Check that its controls and the selected vehicle remain reachable.
4. Open **Bus details** for the age, heading and position description. A bus icon represents a report. Its dimensions, the precise lane and which side of a junction it occupies are estimates.

### Position rules

Street alignment applies to fresh, trip-matched reports with a heading. A mapped road must be within 10 m and agree with the heading within 30° along either direction of the street. The app keeps the reported point if two separate roads are nearly equally plausible. The browser uses existing map tiles. No rider coordinates are involved. Towers can conceal the street beneath a marker from certain angles. A stale or incorrect provider fix can still appear away from a road.

### Reproduce the checks

From the repository root, use Node 24 and Python with Playwright and system Chromium. Install the locked backend packages and start the development server.

```sh
npm ci --prefix backend --ignore-scripts
npm test
python3 -m unittest discover -s tests -p 'test_*.py'
python3 scripts/check_timetable.py
npm run dev
```

In another terminal, run each browser check separately on machines using software rendering.

```sh
site=http://127.0.0.1:3000/
python3 tests/zoom_gallery.py "$site" /tmp/nagar-yatri-zoom
python3 tests/bus_zoom.py "$site"
python3 tests/street_scene.py "$site"
python3 tests/map_controls.py "$site"
python3 tests/map_controls.py "$site" --canvas
python3 tests/radar_overlap.py "$site" /tmp/nagar-yatri-overlap
python3 tests/radar_overlap.py "$site" /tmp/nagar-yatri-light --canvas
python3 tests/rider_journeys.py "$site" /tmp/nagar-yatri-journey --phone
```

The gallery checks a fixed report across four zoom levels. The bus test covers seven street zooms, camera rotation, pitch, both vehicle ends and the clearance between the selected badge and phone sheet. Controlled fixtures stay inside the test browser. Real phones are still needed to check pinch gestures, battery use and graphics performance.
