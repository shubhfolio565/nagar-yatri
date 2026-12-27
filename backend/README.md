# Bengaluru vehicle APIs

Use Node.js 24.22.3 or newer and run `npm ci --prefix backend` from the repository root before `npm test`.

## Local test server

The service uses built-in modules and an invented timetable and feed. It binds to loopback. The public rider app uses the Sites Worker described below to show this fixture when a rider enables Demo fleet.

```sh
node backend/server.mjs
```

Read `http://127.0.0.1:8787/api/bengaluru/vehicles`. Set `PORT` to choose another port. For file-driven tests use `node backend/server.mjs /path/to/synthetic-snapshot.json`. The file format is a full GTFS-Realtime JSON VehiclePositions message using camelCase field names. The small timetable in fixture.mjs supplies route and trip metadata for these examples.

The process shares one in-memory cache. The first request refreshes it. Concurrent readers wait for that refresh, and later requests reuse its contents for 15 seconds. Both successful and failed reads start a retry window. A successful full snapshot replaces the whole previous set, including vehicles that disappeared. Horizontal deployment would require choosing a shared cache or a single ingestion process.

Every response identifies itself with `mode: "test"`. HTTP 200 has an array of usable, deduplicated vehicles. GPS freshness uses the individual fix time at response time, with a 90-second inclusive threshold. Missing and future times have separate states. Bearings are degrees clockwise from north when supplied. A stable vehicle ID determines identity, and a usable newer fix wins over an older one. Route-only matches omit direction. Conflicting static trip and supplied route assignments are flagged. Partially invalid records are counted. An unreadable or invalid snapshot returns HTTP 503 with `vehicles: null` and the time of the last successful read, if any. An available empty snapshot returns HTTP 200 with an empty array. Times are Unix seconds.

```sh
node --test tests/fleet.test.mjs
python -m unittest discover -s tests
```

To exercise an outage locally, start file-driven mode with a missing file. The endpoint returns 503. Place a valid synthetic snapshot there and request again after the retry window. A reproducible full HTTP outage/recovery sequence with eight concurrent readers runs in the Node test suite.

The Sites Worker in `site-worker.mjs` serves the same synthetic fleet at the same-origin API path. A request with `?simulate=outage` returns a test 503 for that request only. The frontend automatically retries normally after five seconds. Route scope includes both directions. All-fleet scope includes unassigned vehicles. Updates replace marker overlays without fitting the route or resetting the camera. To package the site, run `scripts/package-demo-site.sh /absolute/path/to/build.tar.gz` from the checkout root. Static assets are staged in dist/client and the Worker is bundled into dist/server.

## Public fleet

`GET /api/bengaluru/live-vehicles` returns the citywide snapshot. An optional `route` query filters by exact GTFS route ID. The Worker uses one D1 row to coordinate a single demand-driven poll every 30 seconds across deployments and route filters. The row holds a compressed normalized snapshot and check metadata. The Worker registers live reads with `waitUntil` so a disconnect can leave the shared update running. An interrupted writer loses its lease after 30 seconds. A request joining an unfinished local refresh stops sharing that work at the same deadline. A late writer cannot replace a newer result. A failed refresh clears the payload and preserves the last success time. Local development without D1 uses an in-memory cache. If D1 cannot grant a lease, Workers pause upstream polls. A warm Worker can reuse its last valid snapshot with the original timestamps and five-minute expiry. A cold Worker returns 503 and a retry interval. Check the response field `cache` for `shared` or `local`. A new poll retries shared storage.

The browser retries HTTP 500, 502 or 504 once after a random two to three second delay, within the existing 15-second timeout. A response with `Retry-After` skips this immediate retry. If the second attempt fails, live markers clear and a selected bus shows its last known fix.

The Worker starts with Reclaim’s protobuf endpoint. After a failure it tries the other documented format at the next poll. Both formats depend on the same provider. A 503 carries `vehicles: null`, a short `reason` and a `Retry-After` header. A successful empty feed returns 200 and an empty array. A source check times out after eight seconds. Missing or invalid feed timestamps, clock regressions and snapshots over five minutes old fail closed. Individual GPS fixes have their own 90-second freshness threshold. The cache holds the latest result only. There is no rider location history.

Run `python3 scripts/build_live_index.py PATH_TO_GTFS_ZIP` after importing the matching routes and schedules. It checks the ordered stop IDs for every trip. Mismatches retain route-only matching, with no assigned shape, direction or stop. Run `npm test` to confirm the index and timetable agree before packaging. The release script includes the ordered SQL migration in `dist/drizzle`. Sites applies it to the `DB` binding.

[Live bus data: BMTC, via reclaim.city](https://maps.reclaim.city/bengaluru/). The [maintainer's terms](https://github.com/reclaimchennai/India_GTFS/issues/3#issuecomment-7940597182) cover the Reclaim service. Separate BMTC requirements remain open.
