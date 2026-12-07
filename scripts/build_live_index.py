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
    groups = defaultdict(list)
    for row in rows("trips.txt"):
        groups[row["route_id"], row["trip_headsign"], row["shape_id"]].append(row["trip_id"])

index = {"services": services, "routes": routes, "groups": [[*key, ids] for key, ids in groups.items()]}
path = Path(__file__).resolve().parents[1] / "backend/live-index.json"
path.write_text(json.dumps(index, ensure_ascii=False, separators=(",", ":")))
