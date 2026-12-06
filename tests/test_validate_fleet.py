import unittest

from scripts.validate_fleet import compare


class FleetComparisonTest(unittest.TestCase):
    def snapshot(self, truth, shown):
        return compare(dict(road_segment="A to B", direction="eastbound",
                            observed_at="2026-12-06T09:00:00+05:30",
                            ground_truth=truth, displayed_markers=shown))

    def test_equal_counts_can_hide_errors(self):
        result = self.snapshot(list("ABCD"), [dict(id=i) for i in "ABCE"])
        self.assertEqual(result["comparison"], dict(matched_buses=3, missed_buses=1,
                         unexpected_bus_ids=1, recall=.75, marker_precision=.75, exact_display=False))

    def test_duplicates_are_extra_markers(self):
        result = self.snapshot(["A"], [{"id": "A"}, {"id": "A"}])
        self.assertEqual(result["duplicate_markers"], 1)
        self.assertEqual(result["comparison"]["marker_precision"], .5)

    def test_observed_empty_and_unavailable(self):
        self.assertTrue(self.snapshot([], [])["comparison"]["exact_display"])
        self.assertIsNone(self.snapshot(None, [])["comparison"])
        self.assertIsNone(self.snapshot([], None)["comparison"])
        self.assertIsNone(self.snapshot([], [])["comparison"]["recall"])

    def test_fix_times_scored_separately_from_identity(self):
        fixes = ["2026-12-06T03:28:30Z", "2026-12-06T03:28:29Z", None, "2026-12-06T03:30:01Z"]
        result = self.snapshot(list("ABCD"), [dict(id=i, fix_at=t) for i, t in zip("ABCD", fixes)])
        self.assertEqual(list(result["marker_age_counts"].values()), [1, 1, 1, 1])
        self.assertTrue(result["comparison"]["exact_display"])

    def test_invalid_reference(self):
        with self.assertRaises(ValueError):
            self.snapshot(["A", "A"], [])
