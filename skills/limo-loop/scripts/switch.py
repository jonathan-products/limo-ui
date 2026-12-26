"""One-time activation on the existing dev0 installation. Never starts a worker."""
import fcntl
import os
import shutil
import socket
import subprocess
import sys
from contextlib import ExitStack
from datetime import datetime, timedelta
from pathlib import Path

import loop
from runner import SH, identity, preflight

OLD = [f"limo-dev0-{key}.timer" for key in loop.TIMES]
NEW = "limo-loop.timer"
SOURCE = Path(__file__).resolve().parents[1] / "systemd"
GUARD = "[Unit]\nConditionPathExists=!%h/.local/share/limo-ui-scheduler/loop-state/active\n"


def ctl(op, *args):
    return subprocess.check_output(["systemctl", "--user", op, *args],
                                   text=True, timeout=30).strip()


def active(unit):
    return ctl("show", unit, "-p", "ActiveState", "--value")


def verify(units, enabled):
    for unit in units:
        expected = ("enabled", "active") if enabled else ("disabled", "inactive")
        if (ctl("is-enabled", unit) if enabled else disabled(unit), active(unit)) != expected:
            raise RuntimeError(f"wrong timer state: {unit}")


def disabled(unit):
    try:
        return ctl("is-enabled", unit)
    except subprocess.CalledProcessError as exc:
        if exc.output.strip() != "disabled":
            raise
        return "disabled"


def idle(units):
    for unit in units:
        if active(unit) not in ("inactive", "failed"):
            raise RuntimeError(f"worker busy: {unit}")


def prepare(state, units, first):
    state.mkdir(mode=0o700)
    (state / "backup").mkdir()
    (state / "start").write_text(first + "\n")
    for timer in OLD:
        service = timer.replace(".timer", ".service")
        for name in (timer, service):
            shutil.copy2(units / name, state / "backup" / name)
        guard = units / (service + ".d")
        guard.mkdir(exist_ok=True)
        with (guard / "80-limo-loop.conf").open("x") as out:
            out.write(GUARD)
    for path in SOURCE.glob("limo-loop*"):
        with (units / path.name).open("xb") as out:
            out.write(path.read_bytes())
    ctl("daemon-reload")


def restore(state):
    # Keep the new schedule authoritative until the guarded old timers are ready.
    ctl("enable", "--now", *OLD)
    verify(OLD, True)
    if (state / "active").exists():
        (state / "active").rename(state / "paused")
        loop.flush_dir(state)
    ctl("disable", "--now", NEW)
    verify([NEW], False)


def activate(state, units, now):
    if "00:40" <= now.strftime("%H:%M") < "09:25":
        raise RuntimeError("choose a window outside the morning schedule")
    verify(OLD, True)
    idle([t.replace(".timer", ".service") for t in OLD])
    if any((units / p.name).exists() for p in SOURCE.glob("limo-loop*")):
        raise RuntimeError("existing loop installation")
    first = now.date() if now.strftime("%H:%M") < "00:40" else now.date() + timedelta(days=1)
    prepare(state, units, first.isoformat())
    try:
        # Until the marker is durable, only the original services are eligible.
        ctl("enable", "--now", NEW)
        verify([NEW], True)
        (state / "active").touch(exist_ok=False)
        loop.flush_dir(state)
        ctl("disable", "--now", *OLD)
        verify(OLD, False)
        idle([t.replace(".timer", ".service") for t in OLD])
    except BaseException:
        restore(state)
        raise


def change(home, op, now):
    base = home / ".local/share/limo-ui-scheduler"
    units = home / ".config/systemd/user"
    state = base / "loop-state"
    paths = [(base, "loop-switch")]
    if op == "rollback":
        paths += [(state, key) for key in ("control", *loop.TIMES)]
    with ExitStack() as stack:
        for root, key in paths:
            if not stack.enter_context(loop.exclusive(root, key)):
                raise RuntimeError("controller or worker busy")
        for mode in ("production", "verify"):
            for key in loop.TIMES:
                lock = base / "dev0-schedule/locks" / f"{mode}-{key}"
                stream = stack.enter_context(lock.open("a"))
                fcntl.flock(stream, fcntl.LOCK_EX | fcntl.LOCK_NB)
        if op == "activate":
            activate(state, units, now)
        elif op == "rollback":
            idle([f"limo-loop@{key}.service" for key in loop.TIMES])
            restore(state)


def main(args):
    os.umask(0o077)
    if args not in (["activate"], ["rollback"]) or socket.gethostname().split(".")[0] != identity(loop.BASE)[0]:
        raise SystemExit("dev0 only: activate or rollback")
    if args == ["activate"]:
        loop.main(["inspect"])
        preflight(loop.BASE, "daily")
        subprocess.run(["systemd-analyze", "--user", "verify", *SOURCE.glob("limo-loop*")],
                       check=True, timeout=30)
    now = datetime.now(SH)
    if any(abs((now - datetime.combine(now.date(), datetime.strptime(t, "%H:%M").time(), SH))
               .total_seconds()) < 300 for t in loop.TIMES.values()):
        raise SystemExit("within five minutes of a due boundary")
    change(Path.home(), args[0], now)
    print("verified", args[0])


if __name__ == "__main__":
    main(sys.argv[1:])
