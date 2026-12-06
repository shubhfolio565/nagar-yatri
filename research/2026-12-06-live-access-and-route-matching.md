# Bengaluru live bus data · access and matching decision

6 December 2026, IST. Scope: public documentation, catalogue metadata, the completed citywide study and one new pair of public feed snapshots. The release decision remains to keep the Demo label. No production telemetry access was exercised through IUDX.

## Where to seek access

| Source | What is verified | Access, cost and missing evidence |
|---|---|---|
| BMTC through IUDX | The catalogue returned an ACTIVE, SECURE resource named `live-bus-position-bmtc`. Its provider record names Bengaluru Metropolitan Transport Corporation. The group is `bmtc-gtfs`. The resource describes 10-second observations with trip, route, stop, bearing and operational fields. | Best documented operator access path. Use the consumer portal to identify the Bengaluru resource and request a provider policy. Confirm eligibility, pricing and permitted uses before integration. The advertised interval describes the dataset. Production latency, fleet coverage and credentials require verification with permitted access. |
| Reclaim realtime | Public full snapshots require no key. Provider guidance recommends polling the cached files every 15–30 seconds. Bengaluru trip assignments are inferred from upcoming stops, route direction and timetable proximity. Unmatched buses can keep a position alone. | Endpoint reads worked. An explicit grant covering our public display of live or cached BMTC positions, applicable charges at production scale, and an SLA remain unverified. Polling guidance does not establish a reuse licence. |
| Reclaim / Vonter static timetable | Reclaim’s manifest lists Bengaluru static GTFS under ODbL, identifies its upstream source, and describes the timetable additions and estimated times. | Continue to preserve attribution and applicable ODbL obligations for the static data. Reclaim’s docs specifically describe static licences. Seek a separate answer for the live feed. |
| Bengaluru Transport Stack and partner programmes | CDPG describes progressive agency onboarding under governed access agreements. Historic reporting describes committee/NDA access for noncommercial work. Later reporting identifies named partner discussions. | Potential institutional route. No general free production plan, onboarding guarantee or pass-through rights for Nagar Yatri were verified. |
| Other consumer trackers | Prior study recorded BengaluruBus.one’s automation restriction and KIA Live’s earlier HTTP 403. | Neither was queried for this check. Use only licensed sources as potential production alternatives. |

Primary records: [IUDX resource](https://cos.iudx.org.in/iudx/cat/v1/item?id=8a9c53c2-7291-454e-b173-2d9bfe893eb1), [provider](https://cos.iudx.org.in/iudx/cat/v1/item?id=42c614a9-f166-4f3c-8a1a-7aa6fd565d6f), [resource group](https://cos.iudx.org.in/iudx/cat/v1/item?id=7dde01b1-1865-43fe-9676-d176f06dc2c0), [consumer portal](https://consumer.iudx.org.in/), [discovery guide](https://docs.iudx.org.in/docs/consumer/consumer_data_discovery/), [provider policy guide](https://docs.iudx.org.in/docs/provider/provider_manage_policies/).

Other sources: [Reclaim realtime and fair-use docs](https://api.reclaim.city/docs/#buses), [static manifest](https://maps.reclaim.city/gtfs/feeds.json), [India GTFS](https://github.com/reclaimchennai/India_GTFS), [CDPG project](https://cdpg.org.in/projects/bangalore-transport-stack/), [historical WRI account](https://wri-india.org/sites/default/files/Upload_BLRDD_Practice_Note_13July2023.pdf), [reported partner discussions](https://www.moneycontrol.com/news/india/bengaluru-s-bmtc-to-share-real-time-bus-data-with-namma-yatri-bial-and-tummoc-14048544.html).

## Why the weekly join missed 43.7% of position records

We reconciled the original per-snapshot aggregate counts for the 26 successful scheduled reads, 29 November–5 December. Excluded the baseline and two failed reads. The unit is a position observation across snapshots. The test requires the trip to exist, the route to exist, and the static trip to belong to the supplied route.

| Weekly position classification | Observations |
|---|---:|
| Exact route and trip match | 52,645 |
| Trip ID absent | 40,494 |
| Trip ID supplied but exact join failed | 319 |
| Total | 93,458 |

The last category occurred only in the 5 December 22:03:26 snapshot. Weekly aggregates count the presence of each identifier separately, so they cannot distinguish every missing combination or explain the 319 individual failures retrospectively. The same week’s trip updates contained 52,941 records with trip IDs, including 52,622 exact matches. Counts refer to the [weekly observations](2026-12-05-feed-scorecard.csv).

Missing trip IDs account for **99.2% of the 40,813 unmatched position observations**. Even resolving every supplied trip ID would raise weekly exact coverage only from 56.3% to 56.7%. Refreshing a timetable alone cannot add a trip ID to a position. Proximity to a road or agreement with an inferred timetable cannot verify an actual duty assignment.

## Direct test on 6 December

At **07:28:19 IST**, read one [vehicle snapshot](https://maps.reclaim.city/bengaluru/rt/vehicle_positions.json) and one [trip-update snapshot](https://maps.reclaim.city/bengaluru/rt/trip_updates.json). Both carried the same header timestamp (14 seconds old). Used the provider-paired [static ZIP](https://maps.reclaim.city/gtfs/bengaluru.zip). Its SHA-256 matched both the manifest and the 28 November study ZIP: `dbd654f2307d3cb3c246a6115a936bae11086fb6466b0f280051e170027f279c`. Both copies therefore give the same exact join. The archive declares feed version 20261109.

| Mutually exclusive result | Vehicle positions | Trip updates |
|---|---:|---:|
| Both IDs match the static trip and route | 1,755 | 1,755 |
| Route exists but trip ID is absent from static trips | 167 | 167 |
| Both IDs absent from realtime record | 652 | 0 |
| All other cases, including conflicting route and trip | 0 | 0 |
| Total | 2,574 | 1,922 |

A route-level display could resolve a route for 1,922/2,574 positions (74.7%) in this snapshot, compared with 68.2% for an exact trip join. The extra 167 can have a route label. Their direction, stop sequence and arrivals need independent evidence. Keep the 652 unassigned positions out of route-specific counts. This morning sample diagnoses current failure modes. It does not identify the cause of the previous evening’s 319 failures. Freshness remains a separate problem: only 17.3% of weekly position observations met 90 seconds.

## Next decision and access request brief

For the owner to use if contacting the provider: identify Nagar Yatri as a citywide Bengaluru passenger website expecting around 10,000 monthly users. Cite the exact IUDX resource above. Ask whether the team is eligible for production access and can publicly display per-bus positions and route labels; ask separately about serving derived records through the site's backend, caching and retention, attribution, fees or a free tier, quotas, and commercial-use conditions. Request the paired static feed and versioning rules, timestamp definition, outage reporting, in-service coverage, and a permitted independent dispatch count by time and direction for validation. No request has been submitted.

If display rights are confirmed, validate an authorized sample against independent in-service counts before claiming all buses are shown. Track freshness per vehicle, unknown assignments and route-only matches separately. A feed that updates every ten seconds can still contain an older GPS fix.

## Launch milestone 2 · route without IUDX

Rechecked the [public API documentation](https://api.reclaim.city/docs/#buses) and [feed manifest](https://maps.reclaim.city/gtfs/feeds.json) on 6 December. Reclaim is the leading citywide candidate for keyless access. Its documented realtime polling interval is 15–30 seconds. A single shared reader polling every 30 seconds continuously would make 2,880 upstream requests per day, independent of rider count. That is a proposed usage pattern, not a confirmed quota or tariff. The manifest places ODbL in the static source metadata. Its realtime object lists endpoints. The reviewed material gives no clear production price or explicit permission for our public display and caching of live BMTC positions. KIA Live describes airport services and cannot by itself satisfy the citywide requirement. [KIA project](https://github.com/bengawalk/kia-live)

Decision: proceed with registration-free development. Leave public GPS integration pending a published policy or written clarification covering the proposed use. Keep data quality and independent fleet validation as separate launch decisions even if permission is obtained.

The owner authorized posting on 6 December. GitHub denied issue creation on this external repository through both the connected app and CLI. Submission is pending. [Open the prefilled issue in a personal GitHub session](https://github.com/reclaimchennai/India_GTFS/issues/new?title=Usage+terms+for+Bengaluru+live+vehicle+positions+and+trip+updates&body=We+develop+Nagar+Yatri%2C+a+public+Bengaluru+bus+explorer+expecting+about+10%2C000+monthly+users.+Could+you+point+us+to+the+applicable+terms+for+the+Bengaluru+live+VehiclePositions+and+TripUpdates+feeds%3F+We+propose+one+server-side+poll+every+30+seconds%2C+a+short-lived+latest-snapshot+cache%2C+and+map+markers+showing+route%2C+direction+when+known%2C+and+last+GPS+fix+time.+May+we+serve+these+derived+records+to+visitors+through+our+backend%3F+Please+confirm+any+fees%2C+volume+limits%2C+attribution%2C+retention+limits+and+commercial-use+conditions%2C+and+whether+separate+BMTC+permission+is+required.).

> We develop Nagar Yatri, a public Bengaluru bus explorer expecting about 10,000 monthly users. Could you point us to the applicable terms for the Bengaluru live VehiclePositions and TripUpdates feeds? We propose one server-side poll every 30 seconds, a short-lived latest-snapshot cache, and map markers showing route, direction when known, and last GPS fix time. May we serve these derived records to visitors through our backend? Please confirm any fees, volume limits, attribution, retention limits and commercial-use conditions, and whether separate BMTC permission is required.
