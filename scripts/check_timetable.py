"""Check the Bengaluru explorer timetable and print a release report."""
import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BASELINE = ROOT / "scripts" / "bengaluru-timetable-baseline.json"


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def valid_coordinate(value, limit):
    return type(value) in (int, float) and -limit <= value <= limit


def report(routes, stops, baseline):
    """Print all affected patterns and stops. Return True for a clean snapshot."""
    counts = {
        "route_patterns": len(routes),
        "route_ids": len({route[3] for route in routes}),
        "displayed_route_names": len({route[0] for route in routes}),
        "stops": len(stops),
    }
    print("Bengaluru timetable")
    changed = False
    for key, actual in counts.items():
        expected = baseline[key]
        delta = actual - expected
        changed |= delta != 0
        print(f"{key}: {actual} (baseline {expected}, change {delta:+d})")

    broken = 0
    for name, toward, ids, route_id, shape in routes:
        for position, stop_id in enumerate(ids, start=1):
            if stop_id not in stops:
                broken += 1
                print(f"Missing stop {stop_id} on route {name} toward {toward} "
                      f"(route ID {route_id}, shape {shape}, stop #{position})")

    invalid = 0
    for stop_id, row in stops.items():
        values = row if isinstance(row, list) else []
        problems = []
        for index, field, limit in [(1, "longitude", 180), (2, "latitude", 90)]:
            value = values[index] if index < len(values) else None
            if not valid_coordinate(value, limit):
                problems.append(f"{field}={value!r}")
        if problems:
            invalid += 1
            name = values[0] if values else "(unnamed)"
            print(f"Invalid coordinates for stop {stop_id} ({name}): {', '.join(problems)}")

    print(f"Broken stop references: {broken}. Stops with invalid coordinates: {invalid}.")
    passed = not (changed or broken or invalid)
    print("PASS" if passed else "FAIL")
    return passed


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data-dir", type=Path, default=ROOT / "dist/data",
                        help="directory containing routes.json and stops.json")
    args = parser.parse_args()
    try:
        routes = read_json(args.data_dir / "routes.json")
        stops = read_json(args.data_dir / "stops.json")
        return 0 if report(routes, stops, read_json(BASELINE)) else 1
    except (OSError, ValueError, TypeError, KeyError, IndexError, AttributeError) as error:
        print(f"Timetable check could not complete: {error}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
