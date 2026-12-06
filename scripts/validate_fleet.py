"""Compare one independently verified road snapshot with the displayed markers.

Run: python scripts/validate_fleet.py snapshot.json
See research/fleet-validation.md for the input contract.
"""
import argparse
import json
import sys
from collections import Counter
from datetime import datetime


def instant(value):
    if not isinstance(value, str):
        raise ValueError("timestamps must be ISO 8601 strings with a time zone")
    parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if parsed.utcoffset() is None:
        raise ValueError("timestamps must include a time zone")
    return parsed


def label(value, field):
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"{field} must be a nonempty string")
    return value.strip()


def compare(sample):
    if not isinstance(sample, dict):
        raise ValueError("expected a snapshot object")
    result = {key: label(sample[key], key) for key in ("road_segment", "direction", "observed_at")}
    when = instant(result["observed_at"])
    truth = sample["ground_truth"]
    markers = sample["displayed_markers"]
    if truth is not None and not isinstance(truth, list):
        raise ValueError("ground_truth must be a list or null")
    if markers is not None and not isinstance(markers, list):
        raise ValueError("displayed_markers must be a list or null")

    expected = set() if truth is None else {label(v, "ground-truth ID") for v in truth}
    if truth is not None and len(expected) != len(truth):
        raise ValueError("duplicate ground-truth ID")
    result["in_service_count"] = None if truth is None else len(expected)
    result["displayed_marker_count"] = None if markers is None else len(markers)
    shown = Counter()
    age_counts = Counter()
    for marker in markers or []:
        if not isinstance(marker, dict):
            raise ValueError("expected marker object")
        shown[label(marker["id"], "marker ID")] += 1
        fix = marker.get("fix_at")
        if fix is None:
            age_counts["unknown"] += 1
        else:
            age = (when - instant(fix)).total_seconds()
            bucket = "future" if age < 0 else "within_90s" if age <= 90 else "older_than_90s"
            age_counts[bucket] += 1
    result["duplicate_markers"] = None if markers is None else len(markers) - len(shown)
    result["marker_age_counts"] = None if markers is None else {
        key: age_counts[key] for key in ("within_90s", "older_than_90s", "unknown", "future")
    }
    result["comparison"] = None
    if truth is not None and markers is not None:
        matched = len(expected.intersection(shown))
        result["comparison"] = {
            "matched_buses": matched,
            "missed_buses": len(expected) - matched,
            "unexpected_bus_ids": len(shown) - matched,
            "recall": matched / len(expected) if expected else None,
            "marker_precision": matched / len(markers) if markers else None,
            "exact_display": matched == len(expected) == len(markers),
        }
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("snapshot")
    args = parser.parse_args()
    try:
        with open(args.snapshot, encoding="utf-8") as stream:
            print(json.dumps(compare(json.load(stream)), indent=2))
    except (OSError, KeyError, ValueError) as exc:
        sys.exit(f"Invalid snapshot: {exc}")
