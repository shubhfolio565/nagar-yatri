# Bengaluru test snapshot API

Phase One launch milestone 1. Run from the repository root with Node.js 22 or later. The service uses built-in modules and an invented timetable and feed. It binds to loopback. The public rider app uses the Sites Worker described below to show this fixture when a rider enables Demo fleet.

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

## Reclaim route positions

The Sites Worker serves /api/bengaluru/live-vehicles. Pass a route query containing the exact static route ID to filter the snapshot. With no route filter it returns the normalized fleet, including unresolved assignments. The payload carries mode live, per-vehicle fix age, freshness and assignment. HTTP 503 means the source is unavailable. Refresh the timetable lookup with python scripts/build_live_index.py using the same GTFS archive as the explorer import. Run npm ci --prefix backend before running the Node tests.
