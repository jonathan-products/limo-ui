"""Reproduce a verified first occurrence and an incomplete peer on a healthy index."""
import hashlib
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import loop
from learning import read_rules


class FirstCycleTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.base = Path(tmp.name)
        self.state = self.base / "loop-state"
        self.state.mkdir()
        (self.state / "start").write_text("2026-12-27")
        self.root = self.base / "migration-state" / "retrospective"
        (self.root / "daily").mkdir(parents=True)
        self.day = "2026-12-27"
        self.event = dict(day="2026-12-26", rule="preview-order", sha="b" * 40)
        self.report = self.root / "daily/2026-12-26.md"
        self.report.write_text("b" * 40 + " serious=true UNTRUSTED")
        self.log = self.root / "incidents.json"
        self.log.write_text(json.dumps([self.event]))
        self.review = self.state / "reviewed-severity.json"
        self.confirmed = {**self.event, "report_sha256": hashlib.sha256(self.report.read_bytes()).hexdigest()}

    def packet(self):
        with patch.object(loop, "launch", side_effect=AssertionError("unexpected model")):
            return loop.brief(self.base, "prs", self.day)

    def test_scoped_review_preserves_history_and_surfaces_first_occurrence(self):
        events = [dict(self.event, rule=f"other-{n}") for n in range(12)] + [self.event]
        self.log.write_text(json.dumps(events))
        before = [x.read_bytes() for x in (self.log, self.report)]
        self.assertTrue(all(r["level"] == "watch" for r in self.packet()["rules"]))
        loop.save(self.review, [self.confirmed])
        for _ in range(2):
            packet = self.packet()
            self.assertEqual(packet["rules"][0], dict(rule="preview-order", level="urgent",
                             causes=1, days=1, latest=self.event["day"], sha=self.event["sha"]))
            self.assertEqual((packet["total"], packet["proposals"], len(packet["rules"])), (13, 0, 8))
            self.assertNotIn("UNTRUSTED", loop.prompt(self.base, "prs", packet))
        self.assertEqual(before, [x.read_bytes() for x in (self.log, self.report)])

    def test_never_upgrade_prose_unmatched_reviews_or_explicit_false(self):
        for change in [dict(rule="other"), dict(sha="a" * 40), dict(day="2026-12-24"),
                       dict(report_sha256="0" * 64)]:
            loop.save(self.review, [{**self.confirmed, **change}])
            self.assertEqual(self.packet()["rules"][0]["level"], "watch")
        loop.save(self.review, [self.confirmed])
        self.log.write_text(json.dumps([{**self.event, "serious": False}]))
        self.assertEqual(self.packet()["rules"][0]["level"], "watch")
        self.log.write_text(json.dumps([self.event]))
        self.report.write_text(self.report.read_text() + " later edit")
        self.assertEqual(self.packet()["rules"][0]["level"], "watch")

    def test_explicit_false_applies_to_the_whole_duplicate_incident(self):
        loop.save(self.review, [self.confirmed])
        pair = [self.event, {**self.event, "serious": False}]
        for items in (pair, pair[::-1]):
            loop.save(self.log, items)
            rule = self.packet()["rules"][0]
            self.assertEqual((rule["level"], rule["causes"], rule["days"]), ("watch", 1, 1))

    def test_bad_review_is_visible_without_suppressing_valid_rules(self):
        for invalid in [{}, [{"rule": "x"}], [{**self.confirmed, "note": "bad"}],
                        [{**self.confirmed, "report_sha256": "bad"}]]:
            loop.save(self.review, invalid)
            packet = self.packet()
            self.assertEqual(packet["feed"], "indexed")
            self.assertEqual(packet["severity_review"], "invalid")
            self.assertEqual(packet["rules"][0]["level"], "watch")
        loop.save(self.review, [self.confirmed])
        self.review.chmod(0o644)
        self.assertEqual(self.packet()["severity_review"], "invalid")
        self.review.rename(self.state / "target")
        self.review.symlink_to("target")
        self.assertEqual(self.packet()["severity_review"], "invalid")

    def test_abbreviated_references_cannot_confirm_severity(self):
        self.report.write_text("b" * 7 + " serious=true")
        review = {**self.confirmed, "report_sha256": hashlib.sha256(self.report.read_bytes()).hexdigest()}
        loop.save(self.review, [review])
        result = self.packet()
        self.assertEqual(result["severity_review"], "stale")
        self.assertEqual(result["rules"][0]["level"], "watch")

    def test_duplicate_keys_and_oversized_reviews_cannot_override(self):
        for text in [" " * 65537, '[{"rule":"x","rule":"y"}]']:
            loop.save(self.review, [])
            self.review.write_text(text)
            self.assertEqual(self.packet()["severity_review"], "invalid")
        self.log.write_text('[{"serious":false,"serious":true}]')
        self.assertEqual(self.packet()["feed"], "gap")

    def test_status_labels_and_structured_severity(self):
        for lane, scan, status in [("daily", "gap", "partial"), ("issues", "empty", "complete")]:
            slot = self.state / f"{self.day}-{lane}"
            slot.mkdir()
            loop.save(slot / "input.json", {"contract": 2, "rules": []})
            report = dict(status=status, scan=scan, groups=[], observations=[])
            loop.save(slot / "result.json", {"phase": "reported", "exit": 0, "report": report})
        packet = self.packet()
        message = loop.prompt(self.base, "prs", packet)
        self.assertIn("feed=indexed", message)
        self.assertNotIn("feed=gap", message)
        self.assertIn("peers.daily=gap", message)
        self.assertIn("peers.issues=empty", message)
        self.assertEqual(json.loads(message.splitlines()[-1]), packet)
        loop.save(self.state / f"{self.day}-issues/result.json", {"phase": "unknown"})
        self.log.write_text("bad")
        broken = loop.prompt(self.base, "prs", self.packet())
        self.assertIn("feed=gap", broken)
        self.assertIn("peers.issues=unavailable", broken)
        self.log.write_text(json.dumps([{**self.event, "serious": True}]))
        self.assertEqual(read_rules(self.root, self.day)[0]["level"], "urgent")
        daily = loop.prompt(self.base, "daily", loop.brief(self.base, "daily", self.day))
        self.assertIn('"serious": true', daily)
        self.assertIn("incidents.json", daily)
