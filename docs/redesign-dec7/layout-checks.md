# Layout and control checks · 7 December 2026

Two responsive states expose layout failures particularly well. For stop details, open the standalone Anjanapura RTO Office link (`?stop=02iHgXGQ`) at each size and use Show stop. For search, start from the citywide map and type **Anjanapura**. In both states, test the centre of each visible search, location, zoom, key, refresh, dismiss and result control against the element that actually receives pointer input. Check the stop pin at its tip separately. A bounding box inside the viewport can still be hidden underneath another control.

The baseline was public v26 (`2b5e035`). Chromium used English (India), CSS-pixel viewports, device scale factor 1 and touch enabled. The same cases ran with software WebGL and with WebGL disabled to exercise OpenLayers Canvas. The 393 × 510 case simulates the shorter visual area left for search by a keyboard. The 320 × 425 case also sets the root font size to 200%. Neither emulates Android’s actual keyboard. Reduced motion was enabled throughout; the camera duration for a 380-pixel move was zero on the baseline.

## Baseline reproductions

- At 320 × 568, 393 × 851, 393 × 510 and 320 × 425 the floating search-result panel covered the centre of the active fleet refresh button on both renderers. The DOM still exposed Refresh positions in keyboard navigation. The search results themselves remained tappable.
- At 393 × 510 the selected stop tip settled at y=255 and the overlaid sheet started at y=267, leaving 12 pixels clearance. At 320 × 568 it left 16 pixels. The pin remained visible, but had little space below it for orientation. At 768 pixels wide the map centre sat just 8 pixels beyond the floating detail panel’s right edge.
- Opening the 59-character stop name **Kuvempunagara Bus Stand (BTM Layout) - Platform 25A/60E/164** via its GTFS stop ID fit both renderer popups at 320 × 425. With a doubled root type size, v26’s selected-stop copy stayed at 14 CSS pixels and the map popup stayed at 12 CSS pixels. The fixed-size labels did not follow the rider’s enlarged-type preference.

## Revised layout verification

The following measurements use the redesigned stop view and the same source coordinate. Clearance is the distance from pin tip to sheet top on phones and from the right edge of the panel to the pin in the side-panel layout. Values are CSS pixels, rounded. Reducing a map to its uncovered rectangle can reduce total map area while improving what surrounds the selected point.

| Touch viewport | Detail arrangement | v26 clearance | Revised clearance | Verification |
|---|---|---:|---:|---|
| 320 × 568 | Below map | 16 | 130 | Pin, key, location, zoom and dismiss all reachable |
| 393 × 851 | Below map | 35 | 208 | Both renderers place the pin at (197, 320) |
| 393 × 510 | Below map, simulated keyboard space | 12 | 113 | Pin at (197, 226), outside sheet and controls |
| 851 × 393 | Left panel, horizontal map controls | 49 | 281 | Both renderers centre the pin at (570, 224) |
| 768 × 1024 | Left panel | 8 | 232 | Both renderers centre the pin at (536, 549) |
| 1280 × 830 | Left panel | 264 | 448 | Both renderers centre the pin at (832, 452) |
| 320 × 425, doubled root type | Below map | 5 | 86 on final Canvas check | Pin at (160, 209), sheet begins at y=295; no horizontal document overflow |

**Search and keyboard.** Chromium 156.0.8078.79 returned eight results for Anjanapura on both renderers. At narrow widths the search field, results and header refresh control receive input. The map toolbar is hidden while results are open, which prevents focus moving to a covered control. Escape removes results and restores the map key, location and both zoom controls. At the wider tablet, landscape and desktop sizes these controls stayed reachable while results were open. Reduced motion produced a zero-millisecond camera duration on both renderers.

**Resize regression.** An early candidate retained the old OpenLayers pixel transform after a viewport change. Returning from 320 × 568 to 393 × 851 could leave the selected pin at (160, 243) while the actual map centre had moved to (197, 320). The renderer now flushes one OpenLayers frame after a change in the map element's measured width or height. Repeating the phone, short-phone, landscape, tablet and desktop sequence gave the same pin centre as WebGL at all six ordinary sizes. The doubled-type case also kept the pin outside the sheet.

**Long labels.** The revised full stop name wraps in the scrollable selection panel. The WebGL short-map stress check measured a 44.8 px name at a doubled root size and a panel client width and scroll width of 320 px. When the map height is 175 px or less, the duplicate label popup is suppressed, preserving space for the exact point. The stop remains reachable via the stable content link. The control and geometry checks used responsive Chromium, not a physical touch device or a native Android keyboard.
