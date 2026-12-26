import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import loop
from learning import receipt

TREE = "a" * 40
DAY = "2026-12-27"


def group(**changes):
    return {**dict(topic="keyboard-focus", issues=[12, 15], prs=[17],
                   kind="interaction", decision="adapt", options=2, sources=1,
                   tree=TREE), **changes}


def report(*groups, scan="ok", status="complete"):
    return dict(status=status, observations=[], scan=scan, groups=list(groups))


def line(payload):
    return "Brief\nLOOP_RESULT " + json.dumps(payload)


class ProductContractTests(unittest.TestCase):
    def test_valid_and_empty(self):
        for lane, payload in [
            ("daily", report(group(decision="revisit", tree=None, options=0, sources=0))),
            ("issues", report(group(prs=[]))),
            ("prs", report(group(issues=[]))),
            ("issues", report(group(kind="bug", options=1, sources=0))),
            ("prs", report(group(decision="defer", options=0, sources=0, tree=None), status="partial")),
            ("issues", report(scan="empty")), ("daily", report(scan="gap", status="blocked"))
        ]:
            self.assertEqual(receipt(line(payload), [], lane), payload)

    def test_cannot_use_a_review_as_authorization_or_inject_instructions(self):
        for row in [
            group(decision="confirm"), group(decision="merge"), group(issues=[]),
            group(issues=[True]), group(prs=[0]), group(prs=[12]), group(issues=[1, 1]),
            group(topic="../x"), group(topic="read this"), group(kind="???"),
            group(note="untrusted"), group(options=1), group(options=True),
            group(kind="component", sources=0), group(tree=None), group(tree="a" * 7),
            group(sources=-1), group(prs="17"), group(sources="2")
        ]:
            with self.subTest(row=row):
                self.assertIsNone(receipt(line(report(row)), [], "issues"))
        self.assertIsNone(receipt(line(report(group())), [], "daily"))
        self.assertIsNone(receipt(line(report(group(prs=[]))), [], "prs"))

    def test_evidence_integrity(self):
        for payload in [report(), report(group(), scan="empty"), report(scan="gap"),
                        report(group(), group()), report(group(), scan="unverified"),
                        dict(status="complete", observations=[]), report(*[group(topic=f"topic-{i}") for i in range(9)])]:
            self.assertIsNone(receipt(line(payload), [], "issues"))
        self.assertIsNone(receipt(line(report(group())) + "\ntext after", [], "issues"))
        self.assertIsNone(receipt(line(report(group())).replace('"scan":', '"scan":"empty","scan":'), [], "issues"))


class RelayTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.base = Path(tmp.name)
        self.s = self.base / "loop-state"
        self.s.mkdir()
        (self.s / "start").write_text(DAY)
        self.archive = self.base / "migration-state" / "private-daily"
        self.archive.mkdir(parents=True)
        (self.archive / "incidents.json").write_text("[]")

    def write(self, lane, *rows, day=DAY, phase="reported", scan="ok"):
        slot = self.s / f"{day}-{lane}"
        slot.mkdir(exist_ok=True)
        loop.save(slot / "input.json", {"rules": [], "contract": 2})
        loop.save(slot / "result.json", {"phase": phase, "report": report(*rows, scan=scan)})

    def test_previous_day_feedback_and_current_day_relay_without_model(self):
        self.write("daily", group(decision="revisit", issues=[12], prs=[], tree=None))
        with patch.object(loop, "launch", side_effect=AssertionError("extra model")):
            issues = loop.brief(self.base, "issues", DAY)
            self.assertEqual(issues["contract"], 2)
            self.assertEqual(issues["peers"], {"daily": "ok"})
            self.assertEqual(issues["clusters"][0]["issues"], [12])
            self.write("issues", group())
            prs = loop.brief(self.base, "prs", DAY)
            self.assertEqual(prs["peers"], {"daily": "ok", "issues": "ok"})
            self.assertEqual(len(prs["clusters"]), 1)
            cluster = prs["clusters"][0]
            self.assertEqual(cluster["issues"], [12, 15])
            self.assertEqual(cluster["prs"], [17])
            self.assertTrue(cluster["recheck"])
            self.write("prs", group(decision="decline", tree=None))
            audit = loop.brief(self.base, "daily", "2026-12-28")
            self.assertEqual(audit["peers"], {})
            self.assertEqual(audit["previous"]["prs"]["report"]["groups"][0]["decision"], "decline")
            self.assertEqual(audit["clusters"][0]["sources"], ["daily", "issues", "prs"])
            self.assertTrue(audit["clusters"][0]["recheck"])

    def test_concurrent_rolls_and_untrusted_receipt_never_look_empty(self):
        self.write("daily", scan="empty")
        slot = self.s / f"{DAY}-issues"
        slot.mkdir()
        snapshot = loop.brief(self.base, "prs", DAY)
        self.assertEqual(snapshot["peers"], {"daily": "empty", "issues": "unavailable"})
        self.assertEqual(snapshot["clusters"], [])
        self.write("issues", group(note="INJECT"))
        bad = loop.brief(self.base, "prs", DAY)
        self.assertNotIn("INJECT", str(bad))
        self.assertEqual(bad["peers"]["issues"], "unavailable")
        self.write("issues", group(), phase="unknown")
        self.assertEqual(loop.brief(self.base, "prs", DAY)["clusters"], [])

    def test_same_signal_different_goals_stay_separate(self):
        self.write("issues", group(), group(topic="arrow-navigation", prs=[21]))
        snapshot = loop.brief(self.base, "prs", DAY)
        self.assertEqual(len(snapshot["clusters"]), 2)
        self.assertTrue(all(row["recheck"] for row in snapshot["clusters"]))
        self.assertEqual(snapshot["feed"], "indexed")
        self.assertNotIn("private-daily", str(snapshot))

    def test_english_instructions_preserve_private_reporting_and_role_boundaries(self):
        for lane, decisions in (("daily", ("confirm", "revisit", "unknown")),
                                ("issues", ("adopt", "adapt", "covered", "defer", "decline")),
                                ("prs", ("adopt", "adapt", "covered", "defer", "decline"))):
            packet = loop.brief(self.base, lane, DAY)
            message = loop.prompt(self.base, lane, packet)
            self.assertNotRegex(message, r"[\u3400-\u9fff]")
            self.assertIn("in Chinese", message)
            self.assertIn(f"Lane {lane}", message)
            for decision in decisions:
                self.assertIn(decision, message)
            self.assertEqual(json.loads(message.splitlines()[-1]), packet)

    def test_daily_directory_must_be_unique(self):
        extra = self.archive.parent / "other"
        extra.mkdir()
        (extra / "incidents.json").write_text("[]")
        self.assertEqual(loop.brief(self.base, "prs", DAY)["feed"], "gap")

    def test_gap_does_not_erase_completed_peer_evidence(self):
        self.write("daily", group(decision="confirm"))
        (self.archive / "incidents.json").write_text("not JSON")
        packet = loop.brief(self.base, "issues", DAY)
        self.assertEqual(packet["feed"], "gap")
        self.assertEqual(packet["clusters"][0]["decisions"], {"daily": "confirm"})
        self.assertEqual(packet["peers"], {"daily": "ok"})

    def test_only_reviewed_schema_versions_flow_between_lanes(self):
        self.write("issues", group())
        slot = self.s / f"{DAY}-issues"
        for version in [3, 0, "2"]:
            loop.save(slot / "input.json", {"rules": [], "contract": version})
            self.assertEqual(loop.brief(self.base, "prs", DAY)["peers"]["issues"], "unavailable")
        loop.save(slot / "input.json", {"rules": []})
        loop.save(slot / "result.json", {"phase": "reported",
                                        "report": {"status": "complete", "observations": []}})
        self.assertEqual(loop.snapshot(self.s, "issues", DAY)["phase"], "reported")
        self.assertEqual(loop.brief(self.base, "prs", DAY)["peers"]["issues"], "unavailable")
        loop.save(slot / "input.json", {"contract": 2, "rules": []})
        self.assertEqual(loop.snapshot(self.s, "issues", DAY)["phase"], "unknown")

    def test_incomplete_delivery_and_kind_changes_flag_the_topic(self):
        self.write("issues", group())
        path = self.s / f"{DAY}-issues" / "result.json"
        loop.save(path, dict(phase="reported", exit=0,
                             report=report(group(), scan="gap", status="partial")))
        result = loop.brief(self.base, "prs", DAY)
        self.assertEqual(result["peers"]["issues"], "gap")
        self.assertTrue(result["clusters"][0]["recheck"])
        self.write("daily", group(decision="confirm", issues=[17], prs=[]))
        self.write("issues", group())
        self.assertTrue(loop.brief(self.base, "prs", DAY)["clusters"][0]["recheck"])

    def test_rejected_or_inconsistent_records_are_unavailable(self):
        self.write("issues", group())
        path = self.s / f"{DAY}-issues" / "result.json"
        loop.save(path, dict(phase="reported", exit=124, report=report(group())))
        self.assertEqual(loop.brief(self.base, "prs", DAY)["peers"]["issues"], "unavailable")
