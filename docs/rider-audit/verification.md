# Rider journeys · 6 December 2026

The starting point was public Site v13, application `94c6e63`, documented on GitHub at `6ef6d73`. Tests used the live public URL, Chromium 156.0.8078.79 and the `kn-IN` browser language preference. The desktop used a 1280 × 830 CSS-pixel viewport, normal motion and software WebGL. The 393 × 851 portrait viewport used touch emulation, reduced motion and disabled WebGL to exercise the OpenLayers Canvas fallback. Both used DPR 1. The 393 × 510 focused-search view simulates keyboard space. It does not exercise an Android IME.

## Repeat the checks

With system Chromium and Python Playwright installed, run the following from the repository root. The test creates temporary browsing profiles, reads an actual copied link into a fresh profile, then tests a retired stop ID. Images and JSON are written under the named output directory. The availability-zero test at the end uses a browser-intercepted synthetic empty response. All outage and recovery checks call the deployed demo API.

```sh
python scripts/check_timetable.py
node --test tests/*.test.mjs
python -m unittest discover -s tests
python tests/rider_journeys.py https://nagar-yatri.beigemotor3.chatgpt.site /tmp/rider-desktop
python tests/rider_journeys.py https://nagar-yatri.beigemotor3.chatgpt.site /tmp/rider-phone --phone --canvas
```

| Journey | Public v13 observation | Test in the new release |
|---|---|---|
| Search Anjanapura RTO Office at reduced height | Result visible, 40.2 px tall. Available map 210.7 px. Selecting clears the previously shown 500-D direction. | Measure the result row, available map and visibility. Open both serving directions. |
| Select 215-B toward Anjanapura, then KR Market | Both directions have 24 stops. The original stop is selectable again. | Open a standalone stop in a fresh profile. Select both directions. Verify the selected-stop text. |
| Board toward Hebbala | The two 500-D directions share one Central Silk Board endpoint ID and coordinate. The previous stop popup only gave its name. | Verify selected direction, next stop, local boarding-side qualification, and selected row. |
| Explore and return | Panning preserves the route and selected stop. v13 has no explicit return button. | Pan, wait through outage and recovery, select Show stop and measure the tip against the map center. Select another stop and use Back to restore Bellanduru and the Hebbala direction. |
| Share and expired link | Stop-only Anjanapura and direction-specific Bellanduru links restored in independent profiles. A retired ID showed the recovery message. | Repeat all three, checking displayed stop and direction. |
| Demo outage | On 500-D both renderers showed two markers, then zero with “unavailable”, then two again in 5.4 s. The selected stop and 36-stop list persisted. Desktop center and zoom agreed across all three reads. | Retest on both renderers. Compare successful zero response wording to failed request, observe the legend distinction. |

Baseline integrity: 9,350 patterns, 5,359 route IDs, 5,211 displayed names and 10,165 stops. All stop coordinates and references passed. Six existing Node tests and five Python tests passed.

### Release candidate

The new search result measured 44 CSS px tall. In the simulated 510 px screen, search retained 151.1 px of map. Selecting Central Silk Board on the Hebbala-bound trip showed the next timetable stop and the boarding-side qualification. Back restored Bellanduru City Light Appartment and the Hebbala direction. Both fresh link types and the retired-ID case passed.

Initial Canvas testing found the pin tip 5.8 CSS px above its coordinate. The inline image contributed a text-baseline gap. Block layout restored the tip to within 0.24 px of center in the 393 × 851 view. Desktop WebGL measured 0 px drift on both axes. At Central Silk Board the hosted tile source returned 461 rendered WebGL features in a 760 × 620 stop-only check after the map settled. Feature counts depend on viewport and tile availability.

Before publication, the timetable integrity report, twelve Node tests and five Python tests passed.

## Public release v14

Both public runs passed on 6 December 2026 at approximately 21:00 IST, against release `af15f6b`. The public naming module matched the release file byte for byte. Chromium reported no uncaught page exceptions in either journey. [Public Site](https://nagar-yatri.beigemotor3.chatgpt.site) · [Application commit](https://github.com/shubhfolio565/nagar-yatri/commit/af15f6b) · [Recorded before and after observations](journey-results.json)

| Public test | Desktop WebGL | Touch portrait Canvas |
|---|---|---|
| Find Anjanapura; open 215-B in both directions | Both heads, 24 stops each | Both heads, 24 stops each; 44 px reduced-height result |
| Open independent stop-only, direction-plus-stop and obsolete links | Restored standalone Anjanapura and Hebbala-bound Bellanduru; expired link offered search | Same three outcomes in separate browsing profiles |
| Demo outage on panned 500-D | 2 → 0 → 2 in 5.4 s; center held at 77.677931° E, 12.922692° N, z15 | 2 → 0 → 2 in 5.4 s; pin tip stayed at (98, 119) CSS px relative to map |
| Preserve direction, stop and ordered list through refresh | Hebbala, Bellanduru, 36 stops | Hebbala, Bellanduru, 36 stops |
| Show stop after panning | Tip at center, 0.0 px drift | 0.0 px horizontal, 0.2 px vertical drift |
| Select Central Silk Board and use Back | Next stop SI Apartment HSR Layout; Back restored Bellanduru | Same stop, boarding explanation and return |
| Open legend and simulate successful empty feed | Stale, zero and unavailable explanations; empty response reported “0 demo buses on route 500-D (both directions).” | Same statuses and count |

Both captures below restore the same route-direction-stop link on the deployed Site. The two screens use their native viewport widths. Each shows the boarding coordinate at the pin tip, the selected direction, next stop and local crossing qualification. Neither the map coordinate nor the timetable identifies a verified bay or safe pedestrian crossing. [Open this selection](https://nagar-yatri.beigemotor3.chatgpt.site/?route=500-D&id=BMTC%3A547f8d325735&toward=Hebbala&shape=5TOdeIPI&stop=qg3wD8Qt)

![Public Site v14, desktop WebGL and portrait Canvas showing Central Silk Board toward Hebbala](live-boarding.jpg)
