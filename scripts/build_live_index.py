"""Build the worker's route and trip lookup from the paired BMTC GTFS zip."""
import csv
import io
import json
import re
import sys
from collections import defaultdict
from pathlib import Path
from zipfile import ZipFile

# Service labels apply to a timetable route, not necessarily the dispatched vehicle.
service_tags = {
    "Ordinary": "ordinary", "Ordinary Express": "express", "Express Vistara": "express",
    "Vajra": "vajra", "Vajra Vistara": "vajra", "Vayu Vajra": "airport",
    "Divya Darshana": "darshana",
}

root = Path(__file__).resolve().parents[1]
catalog = json.loads((root / 'dist/data/routes.json').read_text())
patterns = {(route[3], route[4]): route for route in catalog}
counts = json.loads((root / 'dist/data/schedule-counts.json').read_text())

with ZipFile(sys.argv[1]) as archive:
    def rows(name):
        return csv.DictReader(io.TextIOWrapper(archive.open(name), encoding="utf-8-sig"))

    routes, services = {}, {}
    for row in rows("routes.txt"):
        route_id = row["route_id"]
        routes[route_id] = row["route_short_name"]
        tags = {tag.strip() for tag in (row.get("route_desc") or "").split(";")} - {"Mobile ticketing", ""}
        if tags and tags <= service_tags.keys():
            kinds = {service_tags[tag] for tag in tags}
            services[route_id] = kinds.pop() if len(kinds) == 1 else "mixed"
        # MF is a route designation; it says nothing about the vehicle floor or size.
        if services.get(route_id) in (None, "ordinary") and re.match(r"^MF[- ]?\d", routes[route_id], re.I):
            services[route_id] = "feeder"
    trips = {}
    for row in rows("trips.txt"):
        trip_id = row["trip_id"]
        if trip_id in trips:
            raise ValueError(f"Duplicate trip {trip_id}")
        key = row["route_id"], row["shape_id"]
        route = patterns[key]
        if routes[key[0]] != route[0] or (row["trip_headsign"] or route[1]) != route[1]:
            raise ValueError(f"Timetable mismatch on trip {trip_id}")
        trips[trip_id] = key

    # Match the schedule importer's ordered platforms, including repeated stops.
    sequences = defaultdict(list)
    for row in rows("stop_times.txt"):
        sequences[row["trip_id"]].append((int(row["stop_sequence"]), row["stop_id"]))

groups = defaultdict(list)
route_only = {}
for trip_id, key in trips.items():
    sequence = [stop for _, stop in sorted(sequences.pop(trip_id, []))]
    if sequence == patterns[key][2]:
        groups[key].append(trip_id)
    else:
        route_only[trip_id] = key[0]

if sequences or [len(groups[r[3], r[4]]) for r in catalog] != counts:
    raise ValueError("Live trip counts disagree with schedules. Rebuild from the same GTFS archive.")
index = {
    "services": services, "routes": routes,
    "groups": [[rid, patterns[rid, shape][1], shape, ids] for (rid, shape), ids in groups.items()],
    "routeOnly": route_only,
}
path = root / "backend/live-index.json"
staged = path.with_suffix(".tmp")
staged.write_text(json.dumps(index, ensure_ascii=False, separators=(",", ":")))
staged.replace(path)
print(f"{len(trips)-len(route_only)} exact trips, {len(route_only)} route-only trips")
