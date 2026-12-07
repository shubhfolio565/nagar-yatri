"""Build the worker's route and trip lookup from the paired BMTC GTFS zip."""
import csv
import io
import json
import sys
from collections import defaultdict
from pathlib import Path
from zipfile import ZipFile

with ZipFile(sys.argv[1]) as archive:
    def rows(name):
        return csv.DictReader(io.TextIOWrapper(archive.open(name), encoding="utf-8-sig"))

    routes = {row["route_id"]: row["route_short_name"] for row in rows("routes.txt")}
    groups = defaultdict(list)
    for row in rows("trips.txt"):
        groups[row["route_id"], row["trip_headsign"], row["shape_id"]].append(row["trip_id"])

index = {"routes": routes, "groups": [[*key, ids] for key, ids in groups.items()]}
path = Path(__file__).resolve().parents[1] / "backend/live-index.json"
path.write_text(json.dumps(index, ensure_ascii=False, separators=(",", ":")))
