# Adult bus fare estimates

Nagar Yatri looks up an adult single ticket for the selected service, boarding stop and exit stop. Show an estimated total only when every bus leg has a price. Changing buses means buying separate tickets under this feed's transfer rules. Leave the total unavailable if a leg is unpriced. Passes, concessions and subsequent changes to fares can affect the amount collected.

## Source and limits

The 15 December 2026 import uses the [Bengaluru GTFS archive](https://maps.reclaim.city/gtfs/bengaluru.zip) from [Reclaim City](https://github.com/reclaimchennai/India_GTFS) and [Vonter](https://github.com/Vonter/bmtc-gtfs#caveat). The archive matched the [feed catalogue](https://maps.reclaim.city/gtfs/feeds.json) entry for `bengaluru`. The archive URL tracks updates. The imported file is 59,865,680 bytes with SHA-256 `dbd654f2307d3cb3c246a6115a936bae11086fb6466b0f280051e170027f279c`.

Feed version `20261109` covers 9 November 2026 through 9 November 2027 inclusive. This is a service calendar. An individual tariff can change during that period. The feed is an unofficial compilation based on the Namma BMTC 2.0 app. [Vonter's fare collection code](https://github.com/Vonter/bmtc-gtfs/blob/main/scripts/fares.py) uses adult fares and can infer some intermediate fares between matching prices, with sample checks. A feed estimate does not guarantee the conductor's ticket price.

The operator and authority is [Bengaluru Metropolitan Transport Corporation](https://mybmtc.karnataka.gov.in/english). Vonter produced the source dataset. The [adapted fare database](../dist/data/fares) is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Some individual contents of the database are under copyright by BMTC.

## Matching and coverage

GTFS Fares v1 rules identify the route and directional zone pair. They do not identify a specific trip. [Vonter's exporter](https://github.com/Vonter/bmtc-gtfs/blob/main/scripts/gtfs.py) can split a route number into separate route IDs to preserve fare differences. Always match the precise GTFS route ID. Never transfer a fare based on the displayed line number.

The importer verifies each route and shape against its representative trip's ordered stop IDs. It then maps each boarding and alighting platform to its GTFS zone. It omits conflicting prices, missing zones, repeated zones on a pattern and missing rules. At lookup time the route ID, shape ID, entire ordered platform list, forward stop positions and service date must match. A failed request or invalid lookup yields `null`.

The import read 4,076,274 rules for 4,080 of 5,359 route IDs. No conflicting prices were found. Fares exist for 4,320,134 of 5,542,230 forward pairs of stops across the route patterns (77.95%). There is at least one price on 7,031 of 9,350 patterns. One rule can cover several shapes, so the number of priced pairs can exceed the rule count.

| Example on 15 December 2026 | Pattern | Rule | Adult estimate |
| --- | --- | --- | --- |
| 500-D, Hebbala to Central Silk Board | `O8oSF0Jc` | F40 | ₹40 |
| G-6 FLYOVER, Kengeri Railway Station to Corporation | `drssXZ5l` | F38 | ₹38 |
| O EXP-KBS3A, Corporation to Attibele | `MUSmPjEZ` | F69 | ₹69 |
| Corporation to Attibele on a different pattern | `oYX1FPo6` | Missing | Unavailable |

The two priced tickets via Corporation total ₹107. Use the actual route and pattern chosen by the planner for every search. A different option for the same journey may have a different price or no price.

## Refreshing the database

Build routes and schedules from the same GTFS archive first. Check the downloaded SHA-256 against the catalogue and review any changes in the upstream fare policy. Use Python 3.11 or newer and run these commands from the repository root.

```sh
python3 scripts/build_fares.py /path/to/bengaluru.zip
node --test tests/fare.test.mjs
```

The importer streams fare rules grouped by route. It stops if a route appears in disjoint groups, products depart from the supported BMTC whole-rupee single-ticket model, the route and stop data disagree, or rules introduce wildcards or intermediate zones. Recheck sample fares in the source and update fixture dates, identifiers, coverage figures and attribution when refreshing.

The 32 files are selected by route pattern index modulo 32. A record stores the route ID, shape ID, ordered stops and a base64 upper triangle of one-byte price indices. Index zero means unavailable. A positive index selects an INR amount from that file's price list. Requests are made on demand and the lookup runs locally.
