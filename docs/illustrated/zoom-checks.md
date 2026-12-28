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
2. Use **Follow bus**, pinch to zoom in and turn with two fingers. The bus should return to the visible centre without changing the new zoom or heading. Check the direction chevron if a heading was supplied. Zoom back out to see route markers and counts. A tap on a count reveals nearby reports or zooms closer.
3. Pan with one finger to stop following. Try **Map tools**, **Rotate** and **Reset**. On a phone expand and collapse the bus card. Check that its controls and the selected vehicle remain reachable.
4. Open **Bus details** for the age, heading and position description. A bus icon represents a report. Its dimensions, the precise lane and which side of a junction it occupies are estimates.

### Position rules

Street alignment applies to fresh, trip-matched reports with a heading. A mapped road must be within 10 m and agree with the heading within 30° along either direction of the street. The app keeps the reported point if two separate roads are nearly equally plausible. The browser uses existing map tiles. No rider coordinates are involved. Towers can conceal the street beneath a marker from certain angles. A stale or incorrect provider fix can still appear away from a road.

### Browser motion checks · 27 December 2026

The 390 × 844 Chromium touch test reproduced a lost selection lock when both fingers landed. The bus ended about 200 CSS pixels from the centre of the map area above the sheet. Follow should stay on through the gesture and the next fix. A one-finger drag releases it. The lightweight map has a fixed bearing and supports pinch zoom.

These are single runs on Linux with software graphics. The WebKit profile uses the iPhone 13 viewport of 390 × 664 and a device pixel ratio of 3. The Chromium profile uses the Pixel 7 viewport of 412 × 839 and a ratio of 2.625. Each row measures MapLibre render events per second over a 2.5-second camera animation with the same simulated report at the opening location. Results can vary with tile loading and server load. They do not estimate hardware frame rates.

| Browser profile | Action | v45 frames/s | v46 frames/s | v46 median frame interval |
| --- | --- | ---: | ---: | ---: |
| WebKit 26.5 · iPhone 13 | Zoom in | 4.4 | 7.6 | 99 ms |
| | Rotate 90° | 8.4 | 13.1 | 72 ms |
| | Zoom out | 4.8 | 8.4 | 121 ms |
| Chromium 156 · Pixel 7 | Zoom in | 2.6 | 6.2 | 157 ms |
| | Rotate 90° | 3.2 | 8.7 | 105 ms |
| | Zoom out | 3.1 | 7.9 | 134 ms |

The WebGL map uses at most 1.5 drawing pixels per CSS pixel on coarse-pointer screens. This reduces shading work at the cost of some fine map sharpness. HTML controls and route badges retain their display resolution. A trial that switched drawing resolution during movement produced an 835 ms frame gap and slower WebKit results. The fixed cap avoids that transition. The cloud browser still showed visible frame gaps in both profiles.

#### Live reports and camera timing

Public v46 used a real fleet feed. The WebKit run recorded 4.2, 10.2 and 4.0 frames/s for zoom in, rotation and zoom out. Chromium recorded 2.7, 4.0 and 5.3 frames/s. Both held the selected marker within three CSS pixels of centre through an updated report. WebKit counted only one render before the camera stopped in 534 ms. Chromium timed out on its first choice. Selecting a bus that had moved across two polls yielded four intermediate renders in 280 ms. These were individual observations on different buses.

To isolate the timing, a browser-only trial alternated the same marker over a short distance at zoom 16.5, three times per duration and profile. Counts include the settled render after the camera stopped.

| Camera duration | WebKit frames in each trial | Chromium frames in each trial |
| --- | --- | --- |
| 220 ms | 2, 2, 3 | 6, 3, 3 |
| 380 ms | 2, 4, 4 | 5, 5, 6 |
| 500 ms | 3, 5, 5 | 3, 6, 4 |

The 380 ms duration gave both profiles more frames in the median trial and takes the same time as initial Follow. Extending it to 500 ms made the camera take longer with mixed results. Gestures keep their 220 ms correction. Reduced motion, large jumps and mismatched assignments bypass the animation. The app never predicts a bus position between feed requests.

#### Public v47 with the live feed

Each camera measurement below is one run of the public app. The browser profiles use software graphics, so the figures show frame gaps on the test computer. They cannot establish phone frame rates or battery use. The v47 timing change applies to Follow. Tile load, fleet density and host load can vary between zoom and rotation runs.

| Browser profile | Zoom in (fps) | Rotate 90° (fps) | Zoom out (fps) | Longest zoom-in frame gap |
| --- | ---: | ---: | ---: | ---: |
| WebKit · iPhone 13 | 5.1 | 14.6 | 8.3 | 456 ms |
| Chromium · Pixel 7 | 4.9 | 8.8 | 6.6 | 456 ms |

In separate public checks with a real bus selected, both profiles retained Follow at zoom 16.5, at 17.5 after zooming in, after a 45° turn in Map tools and at 16.5 after zooming out. The displayed position stayed within three CSS pixels of the centre above the sheet. Measure the turn from the initial camera bearing because fitting a route can orient the map north.

WebKit also followed a subsequent live fix with an immediate correction. A Chromium run and a later WebKit run did not meet the 150-second update condition. A Chromium retry observed a missing report and loss of Follow. The public API intermittently returned HTML error pages. A separate controlled test reproduced the failure with a single HTTP 500.

#### Recovery checks on v48

The touch regression uses a controlled feed. During Follow, the next poll returns a plain HTTP 500, then the retry returns a new GPS fix. The camera should retain the rider’s zoom, frame the bus and allow them to pan away. After Follow is enabled again, two consecutive failures should clear markers, release Follow and label the selected report as the last known fix. WebGL and the fixed-bearing Canvas fallback passed these checks in Chromium with the v48 script.

The public v47 and v48 samples each used eight normal citywide API checks, about 16 seconds apart. Four v47 checks returned HTTP 500. All eight v48 checks returned HTTP 200 across four distinct cache updates. This short sample cannot identify the root cause of the hosting errors or establish long-term uptime.

#### Public v48 with the live feed · 28 December 2026

These measurements are MapLibre render events per second on Linux. Both profiles reached the requested zoom and bearing. WebKit finished its three camera measurements before Chromium began. Its Follow test was still running during the first Chromium trial. The second Chromium trial ran alone. These are individual runs with visible frame gaps. They cannot rank the two phones or predict how smoothly they render on hardware.

| Profile | Zoom in (fps) | Rotate 90° (fps) | Zoom out (fps) | 95th percentile zoom-in interval |
| --- | ---: | ---: | ---: | ---: |
| WebKit 26.5 · iPhone 13 | 9.0 | 15.7 | 8.1 | 185 ms |
| Chromium 156 · Pixel 7, shared load | 2.4 | 4.6 | 3.0 | 875 ms |
| Chromium 156 · Pixel 7, isolated | 4.1 | 8.4 | 7.8 | 482 ms |

On 27 December, Chromium kept Follow active and the selected zoom through a 483-metre position change. WebKit kept Follow active but timed out with a GPS update already 115 seconds old. In a separate replay, both profiles centred the same 359-metre change within three CSS pixels. The test held the second real API response in the browser until Follow was active on the first one. These large changes used immediate corrections.

On 28 December, WebKit passed a live update without buffering. The marker settled within three CSS pixels of centre at the selected zoom. MapLibre emitted one intermediate render over 479 ms for a requested 380 ms correction. The positioning check passed, but motion still looked abrupt in software rendering. The first Chromium trial timed out after 150 seconds waiting for a changed position and centred camera. It did not capture enough information to identify the cause. The isolated Chromium run passed on a subsequent live position. The camera used an immediate correction, retained its zoom and settled within three CSS pixels of centre. Future follow timeouts log the fix age, whether the report moved, marker selection, Follow state and the number of camera moves. They omit identifiers and coordinates.

### 3D motion · 28 December 2026

One controlled report near KR Circle, the same public map data, 47° pitch, zoom 16.25 to 18.25, a 90° turn, then back to 16.25. Each move requested 2.5 seconds. Each profile ran alone using Linux software graphics. Playwright served the two versions of the browser files from the checkout. These single runs show frame delivery under this workload. Host load and tile requests can change the results.

| Profile and revision | Zoom in (fps) | Turn (fps) | Zoom out (fps) | 95th percentile frame gaps in that order (ms) |
| --- | ---: | ---: | ---: | --- |
| Chromium · Pixel 7 · v48 | 2.2 | 3.9 | 2.8 | 643 / 418 / 759 |
| Chromium · Pixel 7 · v49 | 4.6 | 11.7 | 6.7 | 455 / 149 / 318 |
| WebKit · iPhone 13 · v48 | 3.3 | 8.0 | 2.8 | 842 / 204 / 561 |
| WebKit · iPhone 13 · v49 | 4.1 | 7.8 | 4.0 | 483 / 167 / 470 |

With Follow active, v48 showed 9.6 CSS pixels of temporary drift in WebKit. Chromium rendered no intermediate frame for that update. The new check measures the 3D position at movement start and both the model and touch target on subsequent moving frames. It also checks that each zoom button and a 45° turn finish in one camera move. Both profiles showed zero measured drift through those controls and a short correction. The correction produced five intermediate frames in Chromium and two in WebKit. The 380 ms request took 456 ms and 674 ms respectively. Reduced motion and long jumps centred directly. A run that lost the detailed 3D layer was discarded and the test now checks for renderer warnings.

An earlier experiment hid rooftop details and shadows during gestures. WebKit rotation reached 13 fps, but objects vanished and reappeared on each turn. Version 49 keeps them visible. All six 95th percentile gaps fell in this comparison. Average WebKit rotation stayed close to 8 fps. Frame gaps remain visible on this renderer.

#### Public v49 with the live feed

The published map used a real feed. The two profiles timed camera moves in sequence. WebKit started while the first Chromium window was waiting for another fix. The number of buses and the availability of tiles change between runs.

| Profile | Zoom in (fps) | Turn (fps) | Zoom out (fps) | 95th percentile frame gaps in that order (ms) |
| --- | ---: | ---: | ---: | --- |
| Chromium · Pixel 7 | 4.4 | 14.2 | 10.0 | 431 / 164 / 186 |
| WebKit · iPhone 13 with Chromium open | 2.5 | 14.1 | 6.2 | 1,338 / 125 / 324 |
| WebKit · iPhone 13 alone | 6.4 | 14.7 | 10.1 | 221 / 119 / 178 |
| WebKit · same window, second pass | 11.4 | 26.0 | 8.9 | 167 / 46 / 163 |

The isolated WebKit run repeated the three camera moves in the same window after resetting the zoom and bearing. The 1,338 ms zoom-in pause did not recur. Differences in tile readiness and shared CPU load prevent isolating a single cause.

Both profiles followed a real bus through the public controls at zoom 16.5, then 17.5, a 45° turn, and back to 16.5. Each settled within one CSS pixel of the intended point. In a separate follow check WebKit centred a subsequent live GPS change within three CSS pixels and retained the zoom. The 380 ms camera move took 582 ms with two intermediate frames. Chromium also centred a new live position while retaining Follow and zoom. That update used an immediate correction. It tests the landing position only.

On the published build, both profiles repeated the controlled check with the final angle and zoom assertions. They passed all three controls with one move each, zero measured drift during the short GPS correction, immediate reduced-motion and large corrections, and no dropped 3D layers. These final functional checks ran concurrently and are excluded from the timing comparisons.

### First zoom during scene preparation · 28 December 2026

The new `--interrupt` case loads the detailed city and a controlled bus, nudges the bearing by 2° and requests zoom 18.25 as soon as the next street build queries the map. The camera starts at zoom 16.25 and requests 1.2 seconds of motion. The test tracks when the browser runs the pending zoom, when MapLibre first renders, and every replacement of the scenery. The older app finished the unwanted scene at 16.25 first. The updated app retained the previous complete scene until it could replace it at 18.25.

| Browser profile | Revision | Wait for zoom handler | First render after request | Renders including final |
| --- | --- | ---: | ---: | ---: |
| Chromium · Pixel 7 | v49 | 237 ms | 467 ms | 8 |
| Chromium · Pixel 7 | v50 | 11 ms | 232 ms | 10 |
| WebKit · iPhone 13 | v49 | 328 ms | 492 ms | 5 |
| WebKit · iPhone 13 | v50 | 131 ms | 343 ms | 8 |

One run per row, one browser at a time, using Linux software rendering. Playwright substituted the corresponding checkout scripts in the browser over the public page. The handler wait measures a queued task, and the render event measures submission of map work. Neither is a physical touchscreen latency measurement. The test asserts the correct final scene, active 3D and absence of an obsolete scene update. Frame timings vary with tiles and host load.

In the separate 2.5-second camera test with a fixed report, Chromium recorded 6.3 fps on zoom in, 13.0 on rotation and 12.0 on zoom out. WebKit recorded 6.1, 14.9 and 6.2 fps respectively. Both kept the followed marker centred during the short GPS correction. These measurements still show frame gaps on software graphics.

#### Visual comparison

The fixed report on Chromium used 412 × 839 CSS pixels with cloud decoration off for both versions. At zoom 16.25 both prepared 380 trees, 276 facades and 47 roof fixtures. At zoom 17.5 and pitch 58° the counts were 225, 105 and 14. At zoom 18.25 they were 104, 21 and 5. Only 37 of the 104 trunks needed to be submitted to WebGL at the closest view. The camera can still bring the others back during a pan.

An initial screenshot comparison matched exactly at all three levels. For the final build, the two closer views matched exactly. The 16.25 view differed in 334 of 345,668 pixels, by at most one 8-bit colour step. These results cover the sampled scenes.

#### Public v50 with the live feed

| Profile | Zoom in (fps) | Turn (fps) | Zoom out (fps) | 95th percentile frame gaps in that order (ms) |
| --- | ---: | ---: | ---: | --- |
| Chromium · Pixel 7 | 9.8 | 18.1 | 11.1 | 176 / 112 / 172 |
| WebKit · iPhone 13 with Chromium open | 3.4 | 7.0 | 4.5 | 512 / 320 / 366 |
| WebKit · iPhone 13 alone | 5.4 | 21.3 | 10.1 | 378 / 62 / 145 |
| WebKit · same window, second pass | 6.9 | 10.6 | 4.9 | 325 / 243 / 470 |

Both profiles followed a new live position within three CSS pixels at the chosen zoom. Chromium centred directly. In WebKit an immediate correction was followed by a second move requested for 220 ms. That move took 381 ms with one intermediate frame. The test did not identify the cause. The earlier v49 isolated WebKit zoom-in run reached 6.4 fps. A faster first response in the controlled interruption test does not guarantee a higher sustained rate in all live runs.

The public interruption tests also passed with the two live browsers open, but both showed a long pause. The zoom handlers ran after 45 ms and 34 ms. The first map render took 957 ms in Chromium and 958 ms in WebKit. In a separate public retry with each browser running alone, Chromium ran the handler in 30 ms and rendered the first frame in 324 ms. WebKit ran the handler in 26 ms and rendered the first frame in 151 ms. Both replaced the scene only at zoom 18.25.

### Pinch, GPS changes and first zoom · 28 December 2026

The v50 final-position check could miss motion during a gesture. A two-finger pinch centred above a followed bus moved it 55 CSS pixels away in the iPhone 13 WebKit profile and nearly 200 in Chromium. WebKit finished exactly on target after a return pan. The new test samples every map move. With the change, the same Chromium gesture and synthetic WebKit touch sequence each stayed within one CSS pixel as zoom increased from 16.50 to 17.84 and the map turned about 19°. The pivot releases after the gesture. A one-finger pan still exits Follow.

A WebKit fixture reproduced a second adjustment when the camera jumped to a distant report and a road appeared about four metres from it. The immediate move was followed by a 220 ms correction. The updated build made one immediate move, retained the same anchor on a duplicate poll and aligned the next distinct report to the road. If a fix arrived during a 1.6 s zoom, the map kept the original pivot until the gesture ended and then made one 380 ms correction. The tests also cover reduced motion. A route 362-C check verified that changing the highlighted stop writes the complete route once and an unchanged stop avoids another upload.

#### WebGL work for one bus

The buffer check draws the same neighbourhood three times before the next build can replace it. It counts indices submitted for the custom building mesh and bytes written through WebGL bufferSubData for the bus layer. This excludes base-map drawing, buffer allocation and textures.

| Profile | Facade indices at 16.25 | At 18.25 | Back at 16.25 | Bus bytes per redraw |
| --- | ---: | ---: | ---: | ---: |
| WebKit · iPhone 13, v50 | 18,834 | 18,834 | 18,834 | 100,800 |
| WebKit · iPhone 13, updated | 10,872 | 768 | 10,872 | 280 |
| Chromium · Pixel 7, updated | 12,873 | 1,551 | 12,873 | 280 |

Only blocks whose full geometry lies outside the view are omitted. The renderer retains the original index order, including trim and balconies. Chromium comparison images at the three zoom levels above had identical scenery counts. The middle image matched exactly. The other two differed in 334 and 332 pixels respectively, by at most one 8-bit colour step. The mobile drawing buffers stayed at 438 × 747 in WebKit and 463 × 943 in Chromium.

The browser tests use software graphics on Linux. Chromium injects touch input through its debugging protocol. WebKit receives synthetic touch lists in the map's real event handlers. Neither measures iOS touch delivery or frame rate on Apple hardware. The reduction in submitted data does not translate directly into an equivalent frame-rate gain.

#### Public v51 with the live feed

The deployment at 18:41 IST served all five changed assets from [a3b3341](https://github.com/shubhfolio565/nagar-yatri/commit/a3b33419e04b4e32e0d778fb70ca8152b0b744bf). On the public build the WebKit pinch test measured less than one pixel of drift. When a fixture interrupted a scenery build, the WebKit handler ran after 11 ms and the first map render arrived after 262 ms. The only completed swap was the destination at 18.25. The pre-publication runs reached first render after 128 ms in WebKit and 425 ms in Chromium.

| Live profile | Zoom in (fps) | Turn (fps) | Zoom out (fps) | 95th percentile frame gaps in the same order (ms) |
| --- | ---: | ---: | ---: | --- |
| WebKit · iPhone 13 | 7.4 | 16.5 | 6.5 | 249 / 79 / 471 |
| Chromium · Pixel 7 with WebKit open | 4.0 | 5.7 | 4.4 | 459 / 484 / 516 |

Each sample used a 2.5 s move before selecting a bus. Two additional Chromium sweeps with another browser session open measured 3.1 and 3.4 fps on zoom-in, 4.9 and 5.2 on rotation, and 6.9 and 1.9 on zoom-out. The slower rates and long frame gaps remain visible in software rendering. CPU contention, time of day and the live scene vary across runs. These timings cannot establish a hardware speedup over v50.

In Follow, both profiles kept a selected live bus within one CSS pixel through zoom-in, a 45° turn and zoom-out. Both then centred a new live report within three CSS pixels at the same zoom in one immediate correction. The previous second movement did not recur. The first Android selection eventually moved after a wait of about two minutes. Only 292 of 4,505 fleet reports were fresh during one poll in that interval.

A second Chromium live run reached its 150 s timeout. The bus was still selected and Follow remained on. Its coordinates and timestamp had changed, the last fix was 153 s old, and no camera movement was recorded. That run did not capture screen distance or age on arrival, so the cause remains inconclusive. The live test still requires an actual camera correction. Timeout diagnostics now include age at first observation and screen distance without logging the vehicle ID or location.

Two additional controlled checks exercise intentional exceptions. Movement below one CSS pixel should not start an animation. A newer fix already more than 90 s old on arrival should update the marker's stale status without steering the camera.

### Touch rendering and Follow · 28 December 2026

The controlled WebKit profile used a 438 × 747 drawing buffer with a fixed daytime clock. At the opening camera, one vector split reduced submitted vertex references from 1,062,624 to 398,777. At zoom 18.25, the total fell from 499,015 to 88,605. These counters include repeated indices and instanced geometry. They measure submitted work, not distinct vertices or final pixels.

One initial comparison measured 15.9 fps on zoom-in before splitting and 27.2 with one split, with 95th percentile gaps of 106 and 78 ms. These are single samples, not a device benchmark. A later software run with the final changes and evening lighting recorded 5.8 fps on zoom-in, 16.2 on rotation and 10.4 on zoom-out. Loading street data still causes occasional long frames. The WebKit interruption test rendered the first frame after 122 ms and replaced the scene only at 18.25.

At 16.25 the full scene had 380 trees, 189 custom facades and 27 roof accessories. Two splits left 179 custom facades and visible gaps in the detail layer. One split with seam handling retained 187 facades, 24 accessories and all 380 trees. The base extrusion runs independently. At 17.5 both scenes had 136 trees and 122 facades. At 18.25 both had 66 trees, 20 facades and four roof accessories. We also checked zooms 5, 7, 10 and 12 and returned to the starting view. Keep the 128-unit overlap and the source's 4096-unit extent under review when changing the tile stack.

The motion suite now verifies that an unchanged single bus retains the same button during Follow zoom and rotation. Both browser profiles also passed mid-zoom GPS updates, delayed road data, stale fixes and reduced motion. A new report or a change in grouping still rebuilds the vehicle representation.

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
python3 tests/touch_follow.py "$site"
python3 tests/touch_follow.py "$site" --canvas
python3 tests/touch_follow.py "$site" --webkit-pinch
python3 tests/bus_focus.py "$site"
python3 tests/map_motion.py "$site"
# Requires the Playwright WebKit browser and its library dependencies.
python3 tests/map_motion.py "$site" --webkit
python3 tests/map_motion.py "$site" --interrupt
python3 tests/map_motion.py "$site" --interrupt --webkit
python3 tests/map_motion.py "$site" --buffers
python3 tests/map_motion.py "$site" --buffers --webkit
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

Use `--live` with either motion profile against [the public Site](https://nagar-yatri.beigemotor3.chatgpt.site/) to follow a real report through a GPS update. The test waits up to 150 seconds for an assigned bus that has moved between polls, then up to 150 seconds for a new position while Follow is on. A timeout needs investigation since a vehicle can stop or the provider can go quiet. The live check logs camera timings without logging bus IDs or positions. Its frame count excludes the final render after the camera stops. Without `--live`, the test checks a short update, reduced motion and a large jump with controlled data.
