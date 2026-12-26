import json
import tempfile
import unittest
from datetime import datetime
from pathlib import Path
from unittest.mock import patch

import loop
from learning import read_rules, select, receipt


def at(value):
    return datetime.fromisoformat(value).astimezone(loop.SH)


class ClockTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.base = Path(tmp.name)
        self.state = self.base / "loop-state"
        self.state.mkdir()
        (self.state / "start").write_text("2026-12-27\n")
        (self.state / "active").touch()
        self.now = at("2026-12-27T09:20:00+08:00")

    def due(self, iso):
        return loop.due(self.state, at(iso))

    def test_midnight_and_shanghai_schedule(self):
        self.assertEqual(self.due("2026-12-26T23:59:59+08:00"), [])
        self.assertEqual(self.due("2026-12-26T16:44:59+00:00"), [])
        self.assertEqual(self.due("2026-12-26T16:45:00+00:00"), ["daily"])
        self.assertEqual(self.due("2026-12-27T08:00:00+08:00"), ["daily", "issues"])
        self.assertEqual(self.due("2026-12-27T09:19:59+08:00"), ["daily", "issues"])
        self.assertEqual(loop.due(self.state, self.now), ["daily", "issues", "prs"])
        self.assertEqual(self.due("2026-12-30T23:59:59+08:00"), ["daily", "issues", "prs"])

    def test_no_replay_after_crash_and_no_starvation(self):
        with patch.object(loop, "preflight"), patch.object(loop, "brief", return_value={}), \
             patch.object(loop, "launch", side_effect=RuntimeError("lost")) as launch:
            for lane in loop.TIMES:
                with self.assertRaises(RuntimeError):
                    loop.tick(self.base, self.now, lane)
            self.assertFalse(loop.tick(self.base, self.now, "daily"))
        self.assertEqual(launch.call_count, 3)
        self.assertEqual(loop.due(self.state, self.now), [])
        self.assertEqual(self.due("2026-12-28T00:45:00+08:00"), ["daily"])
        self.assertEqual(loop.history(self.state, "prs", "2026-12-28")["phase"], "unknown")

    def test_disable_and_lock(self):
        with loop.exclusive(self.state, "daily"):
            self.assertFalse(loop.tick(self.base, self.now, "daily"))
        (self.state / "active").unlink()
        self.assertFalse(loop.tick(self.base, self.now, "daily"))

    def test_preflight_retry_does_not_block_other_lanes(self):
        with patch.object(loop, "preflight", side_effect=ValueError("bad")):
            with self.assertRaises(ValueError):
                loop.tick(self.base, self.now, "daily")
        self.assertEqual(loop.due(self.state, self.now), ["issues", "prs"])
        self.assertIn("daily", self.due("2026-12-27T09:36:00+08:00"))

    def test_bad_retry_isolated_from_other_lanes(self):
        retry = self.state / "2026-12-27-daily.retry"
        for invalid in ["{", "{}", "null", '{"tries":false,"after":0}', '{"tries":-1,"after":0}',
                        '{"tries":1,"after":NaN}', '{"tries":1,"after":"bad"}']:
            retry.write_text(invalid)
            self.assertEqual(loop.due(self.state, self.now), ["issues", "prs"])
            self.assertEqual(loop.status(self.base, self.now)["attempts"]["daily"]["reason"],
                             "invalid-retry")

    def test_successful_wrapper_without_valid_receipt_is_not_delivery(self):
        with patch.object(loop, "preflight"), patch.object(loop, "brief", return_value={}), \
             patch.object(loop, "launch", return_value=0):
            with self.assertRaises(RuntimeError):
                loop.tick(self.base, self.now, "daily")
        self.assertNotIn("daily", loop.due(self.state, self.now))
        self.assertEqual(loop.history(self.state, "daily", "2026-12-28")["phase"], "unknown")


class FeedbackTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        (self.root / "daily").mkdir()
        self.event = dict(rule="focus-loss", day="2026-12-24", sha="a" * 40)
        (self.root / "incidents.json").write_text(json.dumps([self.event]))

    def test_missing_report_not_accepted(self):
        report = self.root / "daily/2026-12-24.md"
        with self.assertRaises(ValueError):
            read_rules(self.root, "2026-12-25")
        report.write_text("no evidence")
        with self.assertRaises(ValueError):
            read_rules(self.root, "2026-12-25")
        report.write_text("a" * 7 + " UNTRUSTED")
        self.assertNotIn("UNTRUSTED", str(read_rules(self.root, "2026-12-25")))

    def test_priority_and_rotation(self):
        urgent = dict(rule="severe", level="urgent")
        watch = [dict(rule=f"x{i}", level="watch") for i in range(12)]
        a = select([urgent, *watch], "2026-12-24")
        b = select([urgent, *watch], "2026-12-25")
        self.assertEqual(a[0], urgent)
        self.assertNotEqual(a, b)
        self.assertLessEqual(len(a), 8)

    def test_receipt_only_accepts_offered_rules_and_full_tree(self):
        row = dict(rule="focus-loss", result="caught", tree="a" * 40)
        def log(r):
            return "Run summary\nLOOP_RESULT " + json.dumps(dict(status="partial", observations=[r]))
        self.assertEqual(receipt(log(row), ["focus-loss"])["observations"], [row])
        for bad in (log({**row, "tree": "123"}), log({**row, "rule": "other"}),
                    log({**row, "result": "push"}), "OK", "LOOP_RESULT {}", log(row) + "\n" + log(row)):
            self.assertIsNone(receipt(bad, ["focus-loss"]))


class IndependentRuns(unittest.TestCase):
    setUp = ClockTests.setUp
    def test_latest_gap_overrides_older_success(self):
        day = "2026-12-27"
        slot = self.state / (day + "-prs")
        slot.mkdir()
        loop.save(slot / "input.json", {"rules": []})
        report = {"status": "complete", "observations": []}
        loop.save(slot / "result.json", {"phase": "reported", "report": report})
        self.assertEqual(loop.history(self.state, "prs", "2026-12-28")["report"], report)
        self.assertEqual(loop.history(self.state, "prs", "2026-12-29")["phase"], "missed")
        loop.save(self.state / "2026-12-28-prs.retry", {"tries": 4})
        self.assertEqual(loop.history(self.state, "prs", "2026-12-29")["phase"], "preflight")

    def test_lane_does_not_block_another(self):
        with loop.exclusive(self.state, "issues"), patch.object(loop, "preflight"), \
             patch.object(loop, "launch", return_value=124) as launch:
            self.assertFalse(loop.tick(self.base, self.now, "issues"))
            with self.assertRaises(RuntimeError):
                loop.tick(self.base, self.now, "prs")
            self.assertFalse(loop.tick(self.base, self.now, "prs"))
            self.assertEqual(launch.call_count, 1)

    def test_dispatch_is_local_only_and_never_runs_model(self):
        with patch.object(loop.subprocess, "run") as start, patch.object(loop, "launch") as turn:
            loop.dispatch(self.base, self.now)
            self.assertFalse(turn.called)
            args = start.call_args.args[0]
            self.assertIn("--no-block", args)
            for lane in loop.TIMES:
                self.assertIn(f"limo-loop@{lane}.service", args)
