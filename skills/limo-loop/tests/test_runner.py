import hashlib
import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import runner

THREAD = "00000000-0000-4000-8000-000000000001"


class RunnerTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.base = Path(tmp.name)
        self.old = self.base / "dev0-schedule"
        self.slot = self.base / "loop-state/2026-12-27-prs"
        self.slot.mkdir(parents=True)
        self.run = self.old / "runs/prs.Slot23"
        self.run.mkdir(parents=True)
        (self.slot / "work").write_text(str(self.run))
        (self.run / "thread_id").write_text(THREAD)
        (self.run / "allocated.txt").write_text(THREAD)
        (self.run / "final.md").write_text('Result\nLOOP_RESULT {"status":"blocked","observations":[],"scan":"empty","groups":[]}')
        self.events = self.run / "events.jsonl"
        self.log = [dict(type="thread.started", thread_id=THREAD), dict(type="turn.completed")]
        self.write(self.log)

    def write(self, events):
        self.events.write_text("".join(json.dumps(e) + "\n" for e in events))

    def result(self, code=0):
        return runner.reconcile(self.base, self.slot, "prs", code, [])

    def test_thread_binding_and_crash(self):
        self.assertEqual(self.result()["phase"], "reported")
        self.assertEqual(self.result()["report"]["status"], "blocked")
        self.assertEqual(self.result(124)["phase"], "unknown")
        for events in (self.log[:1], self.log[1:], self.log[::-1], self.log * 2,
                       self.log + [dict(type="turn.failed")], [dict(type="error")]):
            self.write(events)
            self.assertEqual(self.result()["phase"], "unknown")
        self.write(self.log)
        (self.run / "thread_id").write_text("bad")
        self.assertEqual(self.result()["phase"], "unknown")
        (self.run / "thread_id").write_text(THREAD)
        (self.run / "final.md").write_text("")
        self.assertEqual(self.result()["phase"], "unknown")
        (self.run / "final.md").write_text("No receipt")
        self.assertEqual(self.result()["phase"], "unreported")
        (self.slot / "work").write_text("/tmp/elsewhere")
        self.assertEqual(self.result()["phase"], "unknown")

    def test_pinned_adapter_only_adds_context_no_hidden_execution(self):
        src = self.old / "run-lane"
        src.write_text("""set -eu
work="$HOME/dev0-schedule/runs/prs.Slot23"
printf 'original' > "$work/request.txt"
printf 'lane=%s mode=%s run=%s started=%s\\n' a b c d
cd "$b/repo"
printf '%s' "$*" > "$work/argv"
""")
        (self.base / "repo").mkdir()
        (self.slot / "brief").write_text("\n$(touch should-not-execute)\n")
        pins = {"run-lane": hashlib.sha256(src.read_bytes()).hexdigest()}
        with patch.dict(os.environ, {"HOME": str(self.base), "b": str(self.base)}), \
             patch.object(runner, "PINS", pins):
            self.assertEqual(runner.launch(self.base, self.slot, "prs", "2000-01-01"), 75)
            self.assertFalse((self.run / "argv").exists())
            self.assertEqual(runner.launch(self.base, self.slot, "prs", runner.today()), 0)
            self.assertEqual((self.run / "argv").read_text(), "prs production")
            self.assertTrue((self.run / "request.txt").read_text().startswith("original\n$("))
            self.assertFalse((self.base / "repo/should-not-execute").exists())
            src.write_text("exit 0")
            with self.assertRaises(ValueError):
                runner.launch(self.base, self.slot, "prs", runner.today())
