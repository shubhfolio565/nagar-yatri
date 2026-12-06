# Check a road-level bus count

Run this offline after collecting independent evidence of the buses in passenger service inside a defined road segment, in one direction, at one instant. A field count at a single stop over ten minutes measures passages and cannot establish simultaneous occupancy along a whole road. Use synchronized observations covering the segment or an independent operational record that establishes presence there. Document the observation method, time tolerance, segment boundaries and treatment of buses exactly at an endpoint. For incomplete observations use null for ground truth.

Pair that observation with what the rider map actually displayed in the same scope at the same time. Apply the same route filter on both sides if testing a selected route. A second app using the same upstream feed cannot independently establish ground truth. Capturing the raw provider feed alone tests provider coverage, not website behavior.

Assign each vehicle a consistent local alias on both sides. If you have only a total count, or cannot reconcile the identifiers, the identity comparison is unavailable. Keep identifiable source material outside Git. Save the example below as snapshot.json to exercise the checker with **synthetic** data.

```json
{
  "road_segment": "Example Road between Junction A and Junction B",
  "direction": "toward Junction B",
  "observed_at": "2026-12-06T09:00:00+05:30",
  "ground_truth": ["A", "B", "C", "D"],
  "displayed_markers": [
    {"id": "A", "fix_at": "2026-12-06T08:59:20+05:30"},
    {"id": "B", "fix_at": "2026-12-06T08:58:30+05:30"},
    {"id": "C", "fix_at": "2026-12-06T08:54:00+05:30"},
    {"id": "E", "fix_at": null}
  ]
}
```

Run `python scripts/validate_fleet.py snapshot.json` from the repository root. Both sides above count four. Three buses match, one is missing and one is unexpected. Recall and marker precision are both 75%. Two markers have fixes within 90 seconds. An exact display requires the same identities with one marker per vehicle. Freshness is reported separately. Duplicate markers count against precision. An observed empty list means zero; null means unavailable. An empty denominator gives an undefined rate (null).

The checker returns aggregates for a single observation. Repeat at different times and across corridors before drawing conclusions about Bengaluru. As of 6 December there is no independently verified road snapshot in this project and the production site uses a demo vehicle.
