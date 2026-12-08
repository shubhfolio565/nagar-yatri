# Google Maps search and result panels in Bengaluru

On 8 December 2026 at 07:50–07:52 IST we opened a north-up view centered at Central Silk Board (12.91803° N, 77.62355° E, zoom 16). We used signed-out Chromium 156.0.8078.79 with English (India), separate desktop and touch-enabled portrait contexts, and device pixel ratio 1. All dimensions below are CSS pixels from rendered element bounds or computed styles. Coordinates start at the viewport’s upper left. The contact sheet preserves whole screenshots and scales them for comparison. [Open the reference view](https://www.google.com/maps/@12.91803,77.62355,16z?hl=en&gl=in)

![Desktop and touch search in seven states, from the idle field to suggestions, the selected stop and submitted results](google-ui-dec8.jpg)

## Search shell

| State and viewport | Origin | Width × height | Measured corners and content |
|---|---|---|---|
| Idle desktop 1280 × 830 | 88, 16 | 392 × 48 | White shell, 24 px radius all round. Input at 112, 27 measured 262 × 24, 15 px/400. The navigation rail accounts for the extra 72 px left offset. |
| Idle touch portrait 393 × 851 | 8, 4 | 265 × 48 | Same 24 px radius. The text field measured 95 × 24, with Menu, Search and Directions sharing the row and account space to its right. |
| Suggestions open, both | Unchanged | Same as idle | Search shell changed to 16 px upper corners and square lower corners. The joined dropdown had square upper corners and 16 px lower corners. |
| Selected place | Unchanged | Same as idle | Selecting the first transit suggestion closed the dropdown and restored the search shell's 24 px corners. The place details opened in a separate panel. |

The search shell had a computed two-part shadow: 0/2/4 px at 20% black, plus 0/−1/0 px at 2% black. The input itself had zero radius and a transparent fill. Its parent painted the pill. The open dropdown had white fill, 8 px vertical padding and a 0/2/4 px shadow at 20% black. The observed listbox transition duration was zero. This measurement concerns the listbox; no map camera duration was measured.

## How many choices were visible?

Typing **Anjanapura RTO Office** produced five suggestions: two same-name transit stops with different address context, a government office, and two text queries. **Majestic** also produced five suggestions in the sample. The first suggestion row was 46 px tall. Rows and eight-pixel end padding made the five-option desktop list 392 × 246 at (88,64). All five were exposed in full. The full-height phone list was 265 × 246 at (8,52). After shortening the phone to 393 × 510 with the field focused, its listbox height fell to 144 px. Five options remained in the DOM; two fit completely and most of the third was visible. The resized browser simulates occupied keyboard space. It does not reproduce a physical Android keyboard.

Submitting **bus stops near Central Silk Board** opened a separate results feed with nine loaded place links in each sampled session. The first cards measured 100 px tall with about a 1 px divider. Six fit fully in the 408 × 705 desktop feed at (80,80); seven fit fully in the 393 × 748 phone feed at (8,58). These counts describe visible and loaded rows for one query. Neither establishes Google's maximum search-result count. The label, category and Directions button differentiated nearby bus stops and the metro station. The drawer container was rounded to 24 px inside a desktop rail with 32 px outer right corners. Selecting a stop at 393 × 510 produced an almost full-width details panel. Nagar Yatri can reserve map space beside or above its detail surface so the boarding point stays visible.

## Responsive placement

Keeping the same five-option query and varying only the viewport gave these observed widths and origins. At 1024 × 768 the shell remained 392 px wide at (88,16). At 768 × 1024, 700 × 500 and 600 × 500 it stayed 392 px wide and moved left to (16,16). At 480 × 800, 393 × 851 and 320 × 568 it moved to (8,4) and measured 352, 265 and 192 px respectively. Those compact samples reserved 128 px of total horizontal space around the search shell. The tested sizes bound the layout change; they do not establish an exact breakpoint.

For Nagar Yatri, use one 48 px-high search surface whose corners join its suggestions, preserve an approximately 46 px option target, and keep result scrolling independent of the map. Preserve Bengaluru-specific stop identity, direction and source attribution. Space that Google uses for account controls can go to the query and the selected stop name. The web reference supplied design measurements only.

## Applying the measurements to Nagar Yatri

The correction restores the floating layout from before the green header. The live citywide fleet opens at the root URL. The search shell is 392 × 48 px on desktop and uses the available width on phones. A 24 px radius becomes 16 px at the top when the 46 px result rows appear. The list scrolls independently. Selecting a result or tapping the map closes suggestions. Returning to the field reopens suggestions for a retained query.

On the signed-out Google desktop map, search appeared in the upper left, the account actions in the upper right, Layers in the lower left and location and zoom in the lower right. Nagar Yatri uses the account corner for its live fleet count and last check. On a phone that information moves under search and makes room for results when typing. The map key occupies the Layers corner. Desktop details leave the selected point visible to their right. The phone sheet keeps controls and attribution on the exposed map above it.

The audit reproduced two collisions during implementation. A 393 × 851 desktop-renderer emulation placed the attribution toggle underneath Zoom out. Reserving a separate bottom band restored both hit targets. Scrolling a short selection sheet could also move the close action out of reach. Making it sticky kept it reachable while the rest of the sheet scrolled.

## Public verification

Site v31 shipped on 8 December 2026 at 19:07 IST. Fresh Chromium sessions opened the root URL and received 4,572 reports from the genuine Bengaluru feed in the sampled response. The served homepage, search and layout code, both map implementations and route-badge code matched the release bytes. [Live map](https://nagar-yatri.beigemotor3.chatgpt.site/) · [Application commit](https://github.com/shubhfolio565/nagar-yatri/commit/9c1cb811e0ed85afc552ad92330ca6fbfd9a6274)

The public layout checks covered seven viewport and text-size combinations on WebGL and Canvas. Each combination exercised the live overview, open search and selected stop. All 42 checks passed, including the actual click targets for zoom, location, map key, attribution and the close action. The stop pin remained visible after selecting Anjanapura RTO Office. A simulated location produced a single location dot. The tests used controlled fleet reports after the genuine startup sample to keep interaction checks repeatable.

The phone measurements used touch emulation. A shorter viewport represented keyboard space. Physical GPS and the native Android keyboard remain unverified. One public desktop capture displayed a partial tile-loading notice while streets, the fleet layer and search remained usable.

![Published desktop and phone live maps, search suggestions and selected-stop sheet](nagar-ui-v31.jpg)
