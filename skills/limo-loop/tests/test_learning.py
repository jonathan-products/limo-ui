import unittest
from copy import deepcopy

from learning import summarize


TODAY = "2026-12-26"


def event(day, cause, rule="focus-loss", **extra):
    return {"rule": rule, "day": f"2026-12-{day:02}", "sha": cause * 40, **extra}


class LearningTests(unittest.TestCase):
    def test_counts_first_day_per_rule_and_cause_not_observations(self):
        events = [
            event(25, "a"), event(20, "a"), event(20, "b"), event(22, "c"),
            event(22, "c"), event(20, "a", "other"),
        ]
        original = deepcopy(events)
        first, second = summarize(events, TODAY)
        self.assertEqual(events, original)
        self.assertEqual(first["rule"], "focus-loss")
        self.assertEqual((first["causes"], first["days"], first["level"]), (3, 2, "watch"))
        self.assertEqual((first["latest"], first["sha"]), ("2026-12-22", "c" * 40))
        self.assertEqual((second["rule"], second["causes"], second["days"]), ("other", 1, 1))
        self.assertEqual(summarize([], TODAY), [])

    def test_urgency_sticks_even_on_duplicate_and_wins_over_promotion(self):
        events = [
            event(20, "a"), event(21, "b"), event(22, "c"),
            event(24, "a", serious=True), event(25, "a", serious=False),
        ]
        result = summarize(events, TODAY)
        self.assertEqual(result, summarize(events[::-1], TODAY))
        self.assertEqual(result[0]["level"], "urgent")
        self.assertEqual(result[0]["latest"], "2026-12-22")

    def test_priority_recency_and_ties_are_deterministic(self):
        events = [
            event(25, "a", "zulu"), event(25, "b", "alpha"), event(25, "c", "alpha"),
            event(24, "c", "aardvark"), event(19, "d", "urgent", serious=True),
            event(20, "a"), event(21, "b"), event(22, "c"),
        ]
        result = summarize(events, TODAY)
        self.assertEqual(result, summarize(events[::-1], TODAY))
        self.assertEqual(
            [(r["rule"], r["level"]) for r in result],
            [("urgent", "urgent"), ("focus-loss", "candidate"), ("alpha", "watch"),
             ("zulu", "watch"), ("aardvark", "watch")],
        )
        self.assertIn(result[2]["sha"], {"b" * 40, "c" * 40})

    def test_whitelisted_data_only(self):
        events = [event(24, "0", "ab", note="UNTRUSTED"), event(24, "f", "a" * 64)]
        result = summarize(events, TODAY)
        self.assertEqual(len(result), 2)
        for row in result:
            self.assertNotIn("note", row)
        self.assertNotIn("UNTRUSTED", str(result))

    def test_rejects_bad_shape_and_fields_without_partial_results(self):
        good = event(22, "a")
        for invalid in [None, {}, "bad", [good, None], [good, {}]]:
            with self.subTest(invalid=invalid), self.assertRaises(ValueError):
                summarize(invalid, TODAY)
        fields = {
            "rule": [None, "", "a", "a" * 65, "1a", "Bad", "name\n", "../x", "x;echo", "café"],
            "day": [None, "20260220", "2026-02-29", "2026-12-0", TODAY, "2026-12-27"],
            "sha": [None, "A" * 40, "g" * 40, "a" * 39, "a" * 41, "a" * 40 + "\n"],
            "serious": [None, 1, "true"],
        }
        for field, values in fields.items():
            for value in values:
                with self.subTest(field=field, value=value), self.assertRaises(ValueError):
                    summarize([good, {**good, field: value}], TODAY)
        for today in [None, "2026-02-29", "20261225"]:
            with self.subTest(today=today), self.assertRaises(ValueError):
                summarize([], today)
