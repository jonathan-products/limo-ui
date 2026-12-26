"""No live system manager, model, accounts, or network. Linux uses a fake HOME."""
import contextlib
import hashlib
import io
import json
import os
import shutil
import subprocess
import tempfile
import unittest
from datetime import datetime, timedelta
from pathlib import Path
from unittest.mock import patch

import loop
import runner

ROOT = Path(__file__).resolve().parents[1]
TEMPLATE = """set -eu
work="$HOME/.local/share/limo-ui-scheduler/dev0-schedule/runs/$1.Slot23"
b="$HOME/.local/share/limo-ui-scheduler"
mkdir "$work"
printf original > "$work/request.txt"
printf 'lane=%s mode=%s run=%s started=%s\\n' a b c d
cd "$b/repo"
id=aaaabbbb-1111-1111-1111-000000000000
echo "$id" > "$work/allocated.txt"
echo "$id" > "$work/thread_id"
echo '{"type":"thread.started","thread_id":"aaaabbbb-1111-1111-1111-000000000000"}' > "$work/events.jsonl"
echo '{"type":"turn.started"}' >> "$work/events.jsonl"
echo '{"type":"turn.completed"}' >> "$work/events.jsonl"
echo 'LOOP_RESULT {"status":"complete","observations":[],"scan":"empty","groups":[]}' > "$work/final.md"
"""


class SystemTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.home = Path(tmp.name)
        self.base = self.home / ".local/share/limo-ui-scheduler"
        self.old = self.base / "dev0-schedule"
        self.s = self.base / "loop-state"
        self.tasks = self.base / "migration-state" / "test-daily"
        for directory in [self.base / "repo", self.old / "runs", self.tasks / "daily"]:
            directory.mkdir(parents=True)
        (self.old / "run-lane").write_text(TEMPLATE)
        (self.tasks / "incidents.json").write_text("[]")

    def test_dispatch_through_stub_and_next_day(self):
        day = runner.today()
        now = datetime.fromisoformat(day + "T10:00:00+08:00")
        self.s.mkdir()
        (self.s / "start").write_text(day)
        (self.s / "active").touch()
        pins = {"run-lane": hashlib.sha256(TEMPLATE.encode()).hexdigest()}
        with patch.dict(os.environ, HOME=str(self.home)), patch.object(loop, "BASE", self.base), \
                patch.object(runner, "PINS", pins), patch.object(loop, "preflight"), \
                patch.object(loop, "check"), contextlib.redirect_stdout(io.StringIO()):
            loop.main(["inspect"])
            loop.main(["status"])
            with self.assertRaises(SystemExit):
                loop.main(["run", "bad"])
            for lane in loop.TIMES:
                self.assertTrue(loop.tick(self.base, now, lane))
                self.assertFalse(loop.tick(self.base, now, lane))
                text = (self.old / f"runs/{lane}.Slot23/request.txt").read_text()
                self.assertTrue(text.startswith("original"))
                self.assertIn("LOOP_RESULT", text)
                actual = json.loads(text.splitlines()[-1])
                self.assertEqual(actual["feed"], "indexed")
                self.assertEqual(actual["contract"], 2)
                expected_peers = {key: "empty" for key in loop.LANES[lane]}
                self.assertEqual(actual["peers"], expected_peers)
                self.assertEqual(actual, json.loads((self.s / f"{day}-{lane}/input.json").read_text()))
            self.assertFalse(loop.dispatch(self.base, now))
            current = loop.status(self.base, now)
            self.assertEqual(current["due"], [])
            self.assertTrue(all(r["phase"] == "reported" for r in current["today"].values()))
            next_day = loop.status(self.base, now + timedelta(days=1))
            self.assertEqual(next_day["feedback"]["previous"], current["today"])
            self.assertEqual(next_day["due"], list(loop.TIMES))

    def test_preflight_verifies_harness_and_identity(self):
        with patch.object(runner, "adapter", return_value="true"), \
                patch.object(runner.subprocess, "run"), \
                patch.object(runner.subprocess, "check_output", return_value=b"wrong"):
            with self.assertRaises(ValueError):
                runner.check(self.base, "prs")
        identity = self.base / "loop-identity.json"
        identity.write_bytes(b'{"host":"example","github_id":12345}')
        identity.chmod(0o600)
        pin = hashlib.sha256(identity.read_bytes()).hexdigest()
        with patch.object(runner, "IDENTITY_SHA256", pin), patch.object(runner, "check"), \
                patch.object(runner.subprocess, "run"), \
                patch.object(runner.subprocess, "check_output", side_effect=[b"99", b"12345\n"]) as call:
            with self.assertRaises(ValueError):
                runner.preflight(self.base, "prs")
            runner.preflight(self.base, "issues")
            self.assertNotIn("GH_TOKEN", call.call_args.kwargs["env"])
            self.assertEqual(call.call_args.kwargs["env"]["HOME"], str(self.home))

    def test_private_installation_identity_fails_closed(self):
        path = self.base / "loop-identity.json"
        with self.assertRaises(OSError):
            runner.identity(self.base)
        path.write_bytes(b'{"host":"example","github_id":12345}')
        pin = hashlib.sha256(path.read_bytes()).hexdigest()
        with patch.object(runner, "IDENTITY_SHA256", pin):
            path.chmod(0o600)
            self.assertEqual(runner.identity(self.base), ("example", b"12345"))
            path.chmod(0o644)
            with self.assertRaises(ValueError):
                runner.identity(self.base)
            path.chmod(0o600)
            path.write_bytes(b'{"host":"other","github_id":12345}')
            with self.assertRaises(ValueError):
                runner.identity(self.base)
            path.rename(self.base / "other")
            path.symlink_to("other")
            with self.assertRaises((OSError, ValueError)):
                runner.identity(self.base)

    def test_timer_and_worker_are_separate(self):
        units = ROOT / "systemd"
        timer = (units / "limo-loop.timer").read_text()
        self.assertIn("Asia/Shanghai", timer)
        self.assertIn("Persistent=true", timer)
        self.assertIn("loop.py tick", (units / "limo-loop.service").read_text())
        worker = (units / "limo-loop@.service").read_text()
        for line in ["loop.py run %i", "TimeoutStartSec=3h", "RestrictAddressFamilies=~AF_INET6",
                     "UMask=0077", "codex-desktop-ipv4.service"]:
            self.assertIn(line, worker)

    def test_nonempty_full_day_round_trip_without_external_calls(self):
        day = runner.today()
        now = datetime.fromisoformat(day + "T10:00:00+08:00")
        self.s.mkdir()
        (self.s / "start").write_text(day)
        (self.s / "active").touch()
        tree = "e" * 40
        def fixture(lane, decision, issues, prs):
            row = dict(topic="focus-on-resize", decision=decision, issues=issues, prs=prs,
                       kind="interaction", options=2, sources=1, tree=tree)
            payload = dict(status="complete", observations=[], groups=[row], scan="ok")
            return f"{lane}) echo 'LOOP_RESULT {json.dumps(payload)}' > \"$work/final.md\" ;;"
        replacement = "\n".join(["case \"$1\" in", fixture("daily", "revisit", [3], []),
                                  fixture("issues", "adapt", [3, 5], [9]),
                                  fixture("prs", "adopt", [5], [9]), "esac"])
        script = TEMPLATE[:TEMPLATE.index("echo 'LOOP_RESULT")] + replacement + "\n"
        (self.old / "run-lane").write_text(script)
        pins = {"run-lane": hashlib.sha256(script.encode()).hexdigest()}
        with patch.dict(os.environ, HOME=str(self.home)), patch.object(runner, "PINS", pins), \
                patch.object(loop, "preflight"), patch.object(loop, "launch", wraps=runner.launch) as launch:
            for lane in loop.TIMES:
                self.assertTrue(loop.tick(self.base, now, lane))
                self.assertFalse(loop.tick(self.base, now, lane))
            self.assertEqual(launch.call_count, 3)
        packet = json.loads((self.old / "runs/prs.Slot23/request.txt").read_text().splitlines()[-1])
        self.assertEqual(packet["clusters"][0]["issues"], [3, 5])
        self.assertEqual(packet["clusters"][0]["prs"], [9])
        self.assertEqual(packet["clusters"][0]["decisions"], {"daily": "revisit", "issues": "adapt"})
        audit = loop.brief(self.base, "daily", (now + timedelta(days=1)).date().isoformat())
        self.assertEqual(audit["previous"]["prs"]["report"]["groups"][0]["tree"], tree)
        self.assertEqual(audit["clusters"][0]["sources"], ["daily", "issues", "prs"])
