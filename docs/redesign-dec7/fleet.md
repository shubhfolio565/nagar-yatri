# Reading reported buses

## What failed

On the public v26 build, a controlled five-report feed placed 500-D and V-500D at 77.59460 E, 12.97160 N. With a 1280 × 830 viewport, selecting the overview group zoomed to two 28 × 28 px buttons with identical bounds at (626, 401). A center-point hit test always returned the second bus. Selecting it and then refreshing against HTTP 503 cleared the card. In the same build the small white route numbers had contrast below 4.5:1 on three family fills.

| Severity | Steps and rider consequence | Resolution and acceptance |
|---|---|---|
| High | Zoom into coincident reports and try to tap the covered one. | Overview groups zoom in. At street scale, a group opens a native **Nearby reports** picker listing route and source bus ID. The selected badge is anchored to the selected report, even when another bus has the same coordinates. Picking a listed bus preserves its own family and ID. |
| High | Read a selected bus through a failed request, a successful empty feed and a recovery. | Failed data removes current markers and shows “Positions unavailable.” A successful empty feed shows zero reports. The selected card retains the last-known bus with an explicit status. The same source ID reconnects when present, including changes of route assignment. The camera stays under rider control. |
| Medium | Inspect green, sky or orange badges at actual size. | Keep the five established fills, use dark text on those three fills, and use white on blue and purple. A stale outline, text, route number and pressed state provide independent cues. |
| Medium | Select one report, switch to a neighbor, then dismiss with Escape. | The card identifies the vehicle by source bus ID, direction, last fix and compass heading if supplied. **Show all buses** or Escape clears route focus and returns keyboard focus to the originating report or its group if still visible. Search and Map key dismiss first when active. |
| Medium | Read route/demo details while the fleet polls. | The demo marker selection is independent of the stop selection and fleet count. Its pressed outline and detail persist across marker replacement. The selected live report opens the v27 focused route view. |
| Low | Enable the two filters together. | The count says “recent, assigned.” Both filters apply together; the map still exposes the viewport subtotal. |

The v27 update arrived during this redesign. The merged view retains its same-route peers, service-colored route geometry, reported and estimated stop disclosure, pattern picker, and **Show all buses**. A background refresh updates selection data without asking the camera to refit. Nearby choices retain the reports encountered when a rider opened an overlapping group.

## Badge ink

| Route examples | Fill | Text | WCAG contrast |
|---|---|---|---:|
| 201-G, unassigned | #2563EB | #FFFFFF | 5.17:1 |
| V-500D | #059669 | #050A12 | 5.26:1 |
| KIA-8 | #0284C7 | #050A12 | 4.84:1 |
| 500-D, MF-5 | #7C3AED | #FFFFFF | 5.70:1 |
| KBS-1I, G-9 | #EA580C | #050A12 | 5.57:1 |

The color rule is shared by citywide badges, selected badges, the focused route title, route-specific vehicles and demo vehicles. The Map key gets its swatch directly from the same palette. The heading disc stays a separate blue/white symbol. Its arrow gives the reported bearing; a dot means bearing unknown. Ratios use the WCAG relative luminance of opaque sRGB fill and text. The heading’s contrast is independent of the badge text.

## Evidence

The public Reclaim-backed endpoint returned HTTP 200 with 4,760 reports at 15:18 IST on 7 December. Of those, 3,381 had a displayed route and 318 had a fix aged 0–90 seconds when counted. This measures one feed response. Ground-truth fleet completeness remains unmeasured.

The browser regression uses a controlled feed, fresh report times, the same coordinates on both renderers and a deliberate 503. Run `python tests/radar_overlap.py SITE_URL OUTPUT_DIRECTORY` and again with `--canvas`. The 393 × 851 Canvas run enables touch; the 1280 × 830 WebGL run uses a desktop viewport. Both request reduced motion. The separate `tests/bus_focus.py` fixture covers route 362-C, stop disclosure, same-route peers, refresh, the variant picker and clearing the selected geometry. `node --test tests/route-badges.test.mjs` checks route families and all five text/background ratios.

![Matched 1280 × 830 fixture, two buses at one coordinate before and after](fleet-comparison.jpg)

Both suites passed on the merged release candidate in Chromium 156.0.8078.79, desktop WebGL and responsive Canvas. After selecting V-500D from identical coordinates, both renderers computed fill `rgb(5, 150, 105)` and text `rgb(5, 10, 18)`. The same bus remained selected through 503, empty and changed-route responses. Escape restored focus to a marker or group. On both renderers the 362-C fixture retained independent peer buttons, the reported stop, the chosen pattern and the explicit return to all buses.
