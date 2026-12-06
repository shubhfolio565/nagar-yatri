# Nagar Yatri — shared project handoff

Updated 6 December 2026 (IST). This is an edited project history for contributors starting a fresh Codex chat. Check the current repository and deployed version before acting on this snapshot.

## Team status · 6 December 2026

| Area | Latest recorded evidence | Next step |
|---|---|---|
| Published site | Public Site v11 (`2755e30`) adds route and stop sharing. Release v10 (`79bc494`) introduced the opt-in demo fleet and same-origin test API. Desktop WebGL and phone-sized Canvas checks passed against the published URL on 6 December. | Use v11 as the baseline. See the [marker audit and release evidence](docs/map-audit/marker-cleanup.md). |
| Route and stop sharing | Copy link captures the route ID, headsign, shape and optional focused stop. Verified on the public Site in fresh Pixel 7 Chromium emulation on 6 December: copying Hebbala-bound 500-D at Bellanduru City Light Appartment reopened that direction and stop. Replacing the stop ID with a retired ID opened route search, where Central Silk Board could be selected. | Recheck a shared 500-D stop after timetable refreshes. |
| Map and interaction checks | Desktop WebGL and phone-sized Canvas smoke checks passed for route 500-D, both 36-stop directions, the Demo marker and Anjanapura search. Five same-centre mobile views scored 20/30 (66.7%) for v7 and v6 and 17/30 (56.7%) for the reconstructed original style. The earlier v5 desktop sample scored 19/30. | Repeat the 500-D and Anjanapura checks after map or data changes. Record the device, release and any regressions. |
| Live fleet study | 28 scheduled snapshots, Nov 29–Dec 5, plus the Nov 28 historical baseline. Of 93,458 position records, 16,193 met the 90-second target. [Dated fleet and direction rows](research/2026-12-05-feed-scorecard.csv). | Keep demo labeling. The 6 December check found the paired timetable identical. 40,494 of 40,813 unmatched weekly positions lacked a trip ID. Validate active buses independently. |
| Fleet validation | [Offline road snapshot checker and observation guide](research/fleet-validation.md) verified with five synthetic tests and the documented CLI example on 6 December. | Collect the first independently verified road snapshot and a comparable display capture once real markers are available. Actual fleet accuracy remains unmeasured. |
| Phase One launch milestone 1 | Completed the [local synthetic snapshot API](backend/README.md). Verified freshness, assignment, deduplication, shared refresh, outage and recovery. Five Node tests and five existing Python tests passed. Default CLI returned 200 with three demo vehicles; missing-file CLI returned 503 with unknown vehicles. | Milestone 2 is production source selection and display rights. IUDX remains on hold. The public synthetic integration is recorded below. |
| Phase One launch milestone 2 | Reclaim documents keyless realtime reads and 15–30 second polling. Production price, caching and public-display rights remain unconfirmed. [Source decision](research/2026-12-06-live-access-and-route-matching.md#launch-milestone-2--route-without-iudx). | [Reclaim issue #3](https://github.com/reclaimchennai/India_GTFS/issues/3) was submitted and verified open with no replies on 6 December. Review the maintainer’s response when available. Continue development with synthetic snapshots. |
| Phase One launch milestone 3 | The published demo shows two synthetic vehicles for 500-D, one stale, and a third unassigned vehicle in All demo vehicles. A duplicate observation produces one marker. On both renderers, a simulated outage cleared the markers, kept the 36-stop list and recovered on the next poll. Six Node tests and five Python tests passed. | Exercise the same interface with an approved production source once rights and terms are clear, then compare displayed vehicles with independent field observations. |
| Production data access | IUDX lists a restricted BMTC vehicle stream. Public display rights and cost remain open. [Access evidence, matching breakdown and request brief](research/2026-12-06-live-access-and-route-matching.md). | IUDX registration and the individual application are on hold at the owner’s request (6 December). The [developer documentation repository](https://github.com/datakaveri/iudx-developer-docs) is a reference for future evaluation. |

The browser favicon uses the header’s dark green N on lime in four icon sizes.

## Colour and camera audit · 6 December

The [five-zoom comparison and interaction findings](docs/map-audit/colour-motion.md) record a 21/30 visual score for the revised palette. Camera travel now scales with screen distance and respects reduced-motion preferences.

## India-wide marker conventions · 6 December 2026

Use the same POI categories, symbols, language and zoom rules across the entire basemap. The Bengaluru timetable is a separate local overlay. A known category can use its verified icon. Other named destinations can use an English label. Unnamed gates and obscure fixtures do not need a generic pin. Keep useful symbols for services such as public transport, hospitals, parking and toilets. The earlier circle fallback described below is superseded.

Site v7 published on 6 December at 07:38 IST. The public style and Canvas bus pictogram matched the application commit. The two WebGL screenshots of Anjanapura 60 Feet Road showed six unnamed gates before the cleanup and zero after. One complete road label replaced two in the same crop. WebGL and Canvas checks covered delayed route loading, selected-stop focus, zoom-out dismissal, 500-D direction changes and Demo on/off. [Coverage, limitations and screenshots](docs/map-audit/marker-cleanup.md)

## Map styling audit · 5 December 2026

The English Google Maps desktop sample showed a pale local-road grid, stronger blue-grey arterial roads, mint parks, cyan water, category icons and selective street labels. At Majestic, building outlines, bus-bay geometry and one-way arrows remained visible at close scale. The previous Liberty style hid its only footprint layer at zoom 14. A production browser without WebGL showed a blank map alongside a working 500-D list.

The published revision retains flat footprints above zoom 14, adds address numbers from 18, extends named relief features, differentiates motorway/arterial/local colours and adds a sprite fallback for POIs. Source ranks still control symbol eligibility at zooms 13/14/15.5. Bus stops enter at 14 and names at 16. English labels use tagged English names or the tile's English compatibility field when it matches its Latin proper name. Missing names leave the available icon or geometry. The timetable keeps its supplied stop names. A lazy-loaded OpenLayers Canvas renderer uses the same open style when MapLibre initialization fails. Rotation is disabled on both renderers. The Canvas vendor module is bundled from scripts/canvas/vendor.js using ol 10.11.0, ol-mapbox-style 13.10.0 and esbuild 0.28.2.

The November 22 OpenFreeMap snapshot exposes 16 vector source layers and the sprite index has 264 entries including variants. One z14 source tile at Anjanapura RTO Office contained 482 POI features, 38 explicit name:en values and 176 features with neither a class nor subclass sprite. Corresponding POI counts were 2,389 at Majestic, 1,624 at Central Silk Board, 2,293 at Connaught Place, 1,570 in Mumbai, one near Nanjangud and 5,070 in central London. These counts include tile buffers and precede rank/zoom filters and collisions. The static timetable separately contains 10,165 Bengaluru stop records.

Compare matched viewport crops using geometry/coverage, label hierarchy, contrast, route/search relevance and viewport usability. Score each observed dimension 0–2 and report the denominator with every percentage. Recheck at multiple zooms and on mobile before generalizing. Style validation and both 36-stop 500-D direction/shape checks passed before publication.

Version 4 (3152cf4) was published and browser-tested on 5 December. Desktop WebGL and mobile Canvas both loaded route 500-D, switched direction, showed its Demo marker and returned both 215-B directions for Anjanapura RTO Office. A same-centre Google z21 observation showed a residential street spanning roughly 50 CSS pixels. The follow-up scales local roads from neighbourhood lines to approximately 46 pixels at that scale, with distinct service-road and arterial widths. A Delhi tile also contained a Devanagari-only name:en tag with a Latin proper-name counterpart. The follow-up handles this observed case.

Version 5 (`5f205a6`) was published successfully on 5 December at 17:42 IST. The served style matched the GitHub file byte-for-byte. On the public Site, the reviewer checked Anjanapura at five scales, the maximum application zoom, 500-D, both directions, the Demo marker, serving routes, desktop and a phone-sized viewport. The five-view visual score went from 18/30 in v4 to 19/30 in v5. On the pre-change non-WebGL device the map was blank and the initial visual score was 0/6. The visual rubric assesses geometry, labels and contrast. It is distinct from the end-to-end task score, which improved from 3/10 to 8/10 on that browser. The next priority is label placement for named minor roads and crowded terminal stops. [Measurements and release evidence](docs/map-audit/README.md).

A source-level follow-up verified an English 3rd Main Road segment within 5 metres of the RTO stop. Version 6 reduces road-label spacing at close zoom and maps rail POIs to the verified railway sprite. The sprite catalogue has railway and no rail entry.

Version 6 (`c656d0b`) was published on 5 December at 17:46 IST. On 6 December the served map style matched the application commit and passed MapLibre style validation. Live WebGL desktop and emulated Canvas phone checks passed both 500-D directions, Demo on/off and Anjanapura's 215-B serving routes. See the [photo sequence, per-zoom scores and remaining map gaps](docs/map-audit/README.md).

## Keeping this handoff current

Share the GitHub `main` link so future contributors see the latest revision. Each editor owns the update for their work, including research and tests that produce no deployment. Refresh the table above when status changes and retain dated decisions and source evidence below. Repository-wide editor instructions live in [AGENTS.md](AGENTS.md).

## Start here

- [GitHub repository](https://github.com/shubhfolio565/nagar-yatri), branch `main`. Each contributor uses their own GitHub access.
- [Existing public Nagar Yatri Site](https://nagar-yatri.beigemotor3.chatgpt.site). Sites project ID `appgprj_6b13f5ef29e48191b38b775ce900cad9` is tracked in `.openai/hosting.json`. An editor needs edit access to this same Site as well as write access to the GitHub repo.
- Last confirmed application release: `79bc494` (Site v10). Version 9 (`b96f52d`) updated the colours and camera. Version 8 (`af9af9f`) added the favicon. Version 7 (`5ec668d`) standardized map markers. Version 6 (`c656d0b`) adjusted street labels and rail symbols. Version 5 (`5f205a6`) expanded street widths at close zoom. Version 4 (`3152cf4`) introduced the English styling and Canvas fallback. Version 3 (`d691846`) shipped nearby stops and landmark changes. Earlier releases: `3e6412f` introduced the citywide explorer and `5397ec6` introduced the cooler street style. This handoff is a subsequent documentation change.

## Product decisions

Nagar Yatri is the chosen pan-India name. Phase one covers Bengaluru buses citywide. The three routes in the feed study are measurement examples only. Later possibilities include Chennai, Mumbai, Hyderabad, metros, a city switcher and current-location selection. The owner expects at least 10,000 monthly users and wants zero map spend. Google Maps is the visual reference. BengaluruBus.one is a rider-experience reference. The project uses its own interface and open map sources. ChatGPT Sites currently hosts the site. A free Vercel domain was discussed for later. Domain registration, live fleet completeness, and future hosting economics remain unconfirmed.

## What riders can use today

Search timetable routes and stops, choose a direction or trip pattern, see its line and ordered stops, tap stops and find serving routes. A static import contains 9,350 patterns, 5,211 distinct displayed route names and 10,165 stop records. These counts describe a timetable snapshot. A stop record can represent one side of a road. Select **Demo fleet** on 500-D to see two sample vehicles with observation ages. **All demo vehicles** also shows the vehicle with an unknown route. The demo uses invented positions and does not read rider or bus GPS. Live GPS, verified arrivals, fare calculation and multimodal journey planning remain future work.

The map is flat MapLibre GL JS with a customized OpenFreeMap Liberty style. Keep 3-D buildings off. The visual priorities are a subtle directional marker, legible route number, muted local streets, stronger major-road names, mint parks and readable landmarks. OpenStreetMap-derived tiles update on the provider’s schedule. The bundled timetable requires a separate refresh. Preserve source and licence attribution.

The Anjanapura audit compared street hierarchy, park shading, POI density and bilingual labels. Priority POIs now begin at zoom 13, nearby timetable stops at 14 and stop names at 16. That release displayed Kannada when supplied. The December English-only revision supersedes this behaviour. A roughly 2.4 km square around Anjanapura contained 28 distinct place-name records, 10 with Kannada names, and 31 timetable stop records. Coverage differs across streets. For a repeatable visual check, search **Anjanapura RTO Office** and zoom in. For route checks, search **500-D**, switch between Hebbala and Central Silk Board, and toggle the demo marker.

## Source and deployment

The site is buildless HTML/CSS/JS. Start at `dist/index.html`, `dist/app.js` and `dist/style.css`. The basemap layers and zoom rules are in `dist/liberty.json`. MapLibre is bundled under `dist/vendor/`. Generated routes, stops and shape buckets are in `dist/data/`. Read `scripts/import_gtfs.py` before regenerating them. Static hosting serves `dist/`. No production live-feed service or application database has been deployed.

For two or three editors, fetch the latest GitHub main and compare it with the existing Sites source before editing. Work on a short branch when edits overlap, merge on GitHub, and choose one editor to publish a given release. Use the Sites workflow for the project ID above, reconcile any newer Site changes, and publish the merged application commit to the existing audience. GitHub and Sites have separate source remotes. A GitHub push alone has not been configured to publish the Site. Verify the deployment succeeded and record its commit here. Keep private credentials in the platform connection. This document can travel between accounts without them.

## Live-data investigation and open decisions

[Reclaim static GTFS](https://maps.reclaim.city/gtfs/bengaluru.zip) supplies stop, route and trip identifiers. Candidate realtime endpoints are [vehicle positions](https://maps.reclaim.city/bengaluru/rt/vehicle_positions.pb) and [trip updates](https://maps.reclaim.city/bengaluru/rt/trip_updates.pb). Provenance leads include [Reclaim API docs](https://api.reclaim.city/docs/#buses), [India GTFS](https://github.com/reclaimchennai/India_GTFS) and [Vonter BMTC GTFS](https://github.com/Vonter/bmtc-gtfs). A public URL alone does not establish rights to redistribute live positions. Free official BMTC production API access, onboarding terms, service levels and citywide coverage are unresolved.

A recorded 28 November 2026 observation at 22:51:55 IST had 1,335 timestamped Reclaim vehicle records, one aged 0–90 seconds, median age 365 seconds and p90 age 1,374 seconds. Only 306 joined to a static trip and route in that observation. This single sample cannot establish typical freshness, physical fleet completeness or ETA accuracy.

Two scheduled investigations were requested in the original account. One researched BMTC/AVLS access, licensed partners, dispatch evidence and fleet completeness, with a Dec 1 14:00 IST target. The other sampled Reclaim for one week, with a Dec 5 22:00 IST summary target. Retrieve the original task results for final counts and status. A fresh editor chat may not inherit those schedules or workspace files. The original workspace used `work/bmtc-observations.jsonl` and `work/bmtc-research/source-ledger.json`.

Compare exact 500-D, KIA-8 and MF-5 in both directions using paired static identifiers. Record sample time, missing/future timestamps, median/p90 age, share within 90 seconds, route/trip/direction matches, failures and peak/off-peak gaps. Preserve aggregate observations. BengaluruBus.one prohibits automated scraping. Its prior aggregate is historical only. KIA Live returned HTTP 403 and was excluded from polling. The ONDC anecdote concerned metro access and does not establish a BMTC fleet API.

The owner wants four real in-service buses on a road to appear as four markers. To substantiate this, compare matched vehicles by road segment, direction and time against independent dispatch or field counts. Measure missing vehicles, false markers, duplicates and latency. Two apps sharing an upstream feed are insufficient corroboration. Validate ETAs separately against observed arrivals.

A possible next backend, pending permission and quality evidence, is a shared server-side feed reader with a latest-position cache, stable vehicle IDs, timestamp checks and a versioned static GTFS join. Let all users read the cached snapshot. Expose observation age and stale/missing status explicitly. Database vendor, refresh interval and production budget are still open decisions.

## Prompt for a new editor

“Read PROJECT_CONTEXT.md in shubhfolio565/nagar-yatri. Check current main and the existing Nagar Yatri Site against the release noted there. Summarize what is live and any newer changes. Use this existing repository and Site for my next task. After publishing a change, update this handoff with the commit, verification and outstanding work.”
