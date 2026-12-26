"""Run cutover/rollback against an isolated manager, never the host's units."""
import subprocess
import tempfile
import unittest
from datetime import datetime
from pathlib import Path
from unittest.mock import patch

import switch


class Manager:
    def __init__(self, fail=False):
        self.enabled = set(switch.OLD)
        self.fail = fail
        self.busy = ""

    def __call__(self, op, *args):
        if op == "is-enabled":
            return "enabled" if args[0] in self.enabled else "disabled"
        if op == "show":
            return "active" if args[0] in self.enabled or args[0] == self.busy else "inactive"
        if op == "enable":
            self.enabled.update(args[1:])
            if self.fail and switch.NEW in args:
                raise RuntimeError("injected enable failure")
        elif op == "disable":
            self.enabled.difference_update(args[1:])
        elif op != "daemon-reload":
            raise AssertionError(op)


class SwitchTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.home = Path(temp.name)
        self.base = self.home / ".local/share/limo-ui-scheduler"
        self.units = self.home / ".config/systemd/user"
        self.units.mkdir(parents=True)
        (self.base / "dev0-schedule/locks").mkdir(parents=True)
        self.s = self.base / "loop-state"
        for timer in switch.OLD:
            for path in (timer, timer.replace(".timer", ".service")):
                (self.units / path).write_text("original")
        self.manager = Manager()
        c = patch.object(switch, "ctl", self.manager)
        c.start()
        self.addCleanup(c.stop)
        self.now = datetime.fromisoformat("2026-12-26T23:30:00+08:00")

    def install(self):
        switch.change(self.home, "activate", self.now)

    def test_cutover_and_rollback(self):
        self.install()
        self.assertEqual(self.manager.enabled, {switch.NEW})
        self.assertTrue((self.s / "active").is_file())
        self.assertEqual((self.s / "start").read_text().strip(), "2026-12-27")
        self.assertEqual(len(list((self.s / "backup").glob("limo-*"))), 6)
        self.assertEqual(len(list(self.units.glob("*.service.d/*loop*.conf"))), 3)
        with self.assertRaises(RuntimeError):
            self.install()
        self.manager.busy = "limo-loop@prs.service"
        with self.assertRaises(RuntimeError):
            switch.change(self.home, "rollback", self.now)
        self.assertEqual(self.manager.enabled, {switch.NEW})
        self.manager.busy = ""
        switch.change(self.home, "rollback", self.now)
        self.assertFalse((self.s / "active").exists())
        self.assertEqual(self.manager.enabled, set(switch.OLD))
        self.assertEqual((self.units / switch.OLD[0]).read_text(), "original")

    def test_failed_rollback_keeps_working_scheduler_and_guard(self):
        self.install()
        def failed_enable(op, *args):
            if op == "enable" and switch.OLD[0] in args:
                raise RuntimeError("cannot enable old timers")
            return self.manager(op, *args)
        with patch.object(switch, "ctl", failed_enable), self.assertRaises(RuntimeError):
            switch.change(self.home, "rollback", self.now)
        self.assertTrue((self.s / "active").is_file())
        self.assertIn(switch.NEW, self.manager.enabled)

    def test_compensation(self):
        self.manager.fail = True
        with self.assertRaises(RuntimeError):
            self.install()
        self.assertEqual(self.manager.enabled, set(switch.OLD))
        self.assertFalse((self.s / "active").exists())

    def test_old_worker_blocks_cutover(self):
        self.manager.busy = "limo-dev0-daily.service"
        with self.assertRaises(RuntimeError):
            self.install()
        self.assertEqual(self.manager.enabled, set(switch.OLD))
        self.assertFalse((self.s / "active").exists())

    def test_real_disabled_exit_code_and_hard_error(self):
        with patch.object(switch, "ctl", side_effect=subprocess.CalledProcessError(
                1, "systemctl", output="disabled\n")):
            self.assertEqual(switch.disabled("t"), "disabled")
        with patch.object(switch, "ctl", side_effect=subprocess.CalledProcessError(
                1, "systemctl", output="not-found\n")), self.assertRaises(subprocess.CalledProcessError):
            switch.disabled("t")

    def test_host_must_match_before_any_switch(self):
        with patch.object(switch.os, "umask"), patch.object(switch, "identity", return_value=("expected", b"12345")), \
                patch.object(switch.socket, "gethostname", return_value="other"), \
                patch.object(switch, "change") as change, self.assertRaises(SystemExit):
            switch.main(["rollback"])
        change.assert_not_called()

    def test_morning_activation_would_skip_a_lane(self):
        with self.assertRaises(RuntimeError):
            switch.change(self.home, "activate", self.now.replace(hour=7))
        self.assertEqual(self.manager.enabled, set(switch.OLD))
