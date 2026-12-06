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
