# Bengaluru through the day

[Open the map](https://nagar-yatri.beigemotor3.chatgpt.site/) · [Design guide](../illustrated/DESIGN.md) · [Project history](../../PROJECT_CONTEXT.md)

## Before and after

The same 960 × 640 view of KR Circle and Cubbon Park at zoom 16.25, 47° pitch and −23° bearing. We rendered the v40 source and v41 lighting in Chromium using fixed IST times and a controlled vehicle response to hold the bus markers in place. The markers in this comparison are test fixtures.

| v40 at 12.30 pm | v41 at 12.30 pm |
| --- | --- |
| ![Earlier muted park and streets](before.jpg) | ![Brighter canopy, sunlit roofs and blue-grey streets](day.jpg) |
| **v41 at 5.55 pm** | **v41 at 8 pm** |
| ![Warm roofs, first pools of street light and a light search panel](dusk.jpg) | ![Lamps along KR Circle, lit windows and navy controls](night.jpg) |

### Street level

This staged view near UB City shows how the lamps and windows read at zoom 17.6. Dark gaps between windows keep the façades legible. The lights have no live data source.

![Window and street lighting along Vittal Mallya Road](street.jpg)

### Public Site

These are captures from the [published Site](https://nagar-yatri.beigemotor3.chatgpt.site/) on 15 December 2026 shortly after 6.30 pm IST. Both use the real clock and vehicle service. Each map is a snapshot. Some positions were old or untimed.

| Desktop · 1080 × 730 | Phone · 390 × 844 |
| --- | --- |
| ![Published city view with reports near KR Circle](live-desktop.jpg) | ![Compact mobile search over the illustrated night view](live-phone.jpg) |

### Journey planning on the fallback map

These phone captures used Canvas, a fixed service date and a browser-only test report. The 500-D timetable, estimated fare and route geometry come from the same published transit data as v40.

| Compare services | Board and get off |
| --- | --- |
| ![Night-time trip options from Hebbala to Central Silk Board](plan.jpg) | ![Journey line and a bottom sheet with time, fare and distance](trip.jpg) |

## How the light changes

We reviewed [Tiny BLR](https://tiny-blr.notacp.workers.dev/) at street and neighbourhood scale on 15 December 2026. Its [view logic](https://tiny-blr.notacp.workers.dev/view.js) uses solar elevation. That explains why evening can begin at different times of the year. Nagar Yatri calculates the sun over central Bengaluru using the [NOAA fractional-year approximation](https://gml.noaa.gov/grad/solcalc/solareqns.PDF) and the device clock. No location permission, remote clock, weather feed or new map provider is needed.

The illustrated city fades as the sun descends from 4° above the horizon to 8° below. The controls, stop names and text halos change together halfway through for legibility. Morning reverses the transition. The clock checks once per minute while the tab is visible and again when it returns to the foreground.

| Example in Bengaluru | First evening lights | Dark controls | Full night |
| --- | --- | --- | --- |
| 15 December 2026 | ~5.35 pm | ~6.01 pm | ~6.28 pm |
| 21 June 2026 | ~6.27 pm | ~6.53 pm | ~7.21 pm |

Times are approximate and in IST. The lights are artwork. They give no information about actual street lighting, safety, building occupancy, traffic or service frequency.

## At different scales

- The city overview keeps major roads warm and parks, water and neighbourhoods distinct. Shield lettering keeps the colour paired with its original sprite. Stop names use a light face and dark halo at night.
- In tilted WebGL, pools of light follow mapped roads from zoom 15. The posts and bulbs share one instanced mesh. Tunnel features are excluded. The grid is anchored in metres and ignores linestring direction, so panning does not reshuffle the lights. The budget is 400 lamps at phone widths and 825 on larger screens.
- The detailed façades from zoom 15.5 vary the occupied windows by building, floor and bay. The camera does not influence the pattern. The regular daytime map does no lamp placement. The fleet uses its own lighting so the bus livery and route numbers stay legible.
- Canvas grades its base separately and leaves transit overlays in their own layer. It omits 3D scenery. With unavailable Three.js, the WebGL base still changes colour. The controls work without a theme switch.

## Regression checks

[Clock and geometry tests](../../tests/daylight.test.mjs) cover summer, winter, equinox, morning and evening, returning to the page, road splits and duplicate features. Run them with `node --test tests/*.test.mjs`. Run [the phone test](../../tests/daylight.py) against a staged or released URL with `python tests/daylight.py URL` and `python tests/daylight.py URL --canvas`. It advances an emulated New York device through Bengaluru's day with an empty test feed and verifies that the camera and an in-progress journey search survive theme changes.

The city tour uses a fixed service date and checks the exact 500-D badge. A substring search previously selected 500-DJ when that bus sorted first. This was a test issue. No schedules, vehicle feeds, routes or fares changed in this release.

## Repository and cache review

Removing old sidebar styles and superseded fleet controls reduced the three existing layout stylesheets by 6,258 bytes. The unused bus-stop PNG now returns 404. The active stop icon, accessible boarding marker, fallbacks, local tiles, vector sprites, licence notices and journey data remain. Root ignore rules cover dependencies, temporary development files, caches and test output. The deployable `dist/` directory remains tracked. The changed styles and scripts have new request URLs. GitHub Actions reported zero stored caches. Shared short-lived vehicle snapshots are part of the live feed's reliability contract. Their lifetime is unchanged.
