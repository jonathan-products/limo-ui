"""Adapter to the operator's pinned, private launcher. No model invocation of its own."""
import hashlib
import json
import os
import re
import stat
import subprocess
from datetime import datetime
from zoneinfo import ZoneInfo

from learning import receipt

SH = ZoneInfo("Asia/Shanghai")
IDENTITY_SHA256 = "ea08db276d5d1becceb0efb2e460ebce55a5f5fba45463b6ba81c158fafeceb3"
PINS = {
    "run-lane": "678fd39d06a26aa1dfec0c30fb91daed11535a949949e0ac83abbd67912ee967",
    "create-visible-thread.py": "c33c2ea30a071cb3070fda0353e7e2fd3632fc25e05c022ba550a71f52619763",
    "prompts/daily.txt": "e1c3f1c0dd1d8bca6b8f733ddab4c69be563d863cc61474b6e62ffe5c73a9c7e",
    "prompts/issues.txt": "c3a5890a73f8ac70c516638ba8f1651cfee81d068442d4d51e2349a2f7bfad86",
    "prompts/prs.txt": "a6455ce4295dc7b6b5edd25e94791d1d0b8d7be1ad333d67f5192f179df1e3d0",
    "skill/SKILL.md": "96033fa4e09c5f6b97890b865375b679da44eb48325c023444e3f6dcdc38f225",
}
THREAD = re.compile(r"[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}")
HARNESS = "7d23b09baf479ec2fc07fa87b942ff0824806090:skills/limo-maintenance/scripts/maintenance.mjs"
BLOB = "faa24ec7b3b588c69ac2e143f9a3daebce6939bff88b35807e09dd227a94ac1b"


def identity(base):
    """Read the separately provisioned deployment identity, never from the checkout."""
    path = base / "loop-identity.json"
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    with os.fdopen(fd, "rb") as stream:
        info = os.fstat(stream.fileno())
        if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or info.st_mode & 0o077:
            raise ValueError("expected an owner-only installation identity")
        raw = stream.read(1025)
    if len(raw) > 1024 or hashlib.sha256(raw).hexdigest() != IDENTITY_SHA256:
        raise ValueError("review changed installation identity")
    data = json.loads(raw)
    host, user = data["host"], data["github_id"]
    if not isinstance(host, str) or not re.fullmatch(r"[a-zA-Z0-9-]+", host) or type(user) is not int or user <= 0:
        raise ValueError("invalid installation identity")
    return host, str(user).encode()


def today():
    return datetime.now(SH).date().isoformat()


def adapter(base, lane):
    old = base / "dev0-schedule"
    for name, digest in PINS.items():
        if name.startswith("prompts/") and name != f"prompts/{lane}.txt":
            continue
        path = old / name
        data = path.read_bytes()
        if path.is_symlink() or hashlib.sha256(data).hexdigest() != digest:
            raise ValueError(f"review changed launcher input: {name}")
        if name == "run-lane":
            source = data.decode()
    anchor = "printf 'lane=%s mode=%s run=%s started=%s"
    boundary = 'cd "$b/repo"'
    if source.count(anchor) != 1 or source.count(boundary) != 1:
        raise ValueError("unrecognized launch boundary")
    capture = '''printf '%s' "$work" > "$LOOP_SLOT/work"
cat "$LOOP_SLOT/brief" >> "$work/request.txt"
'''
    limit = '''
test "$(TZ=Asia/Shanghai date +%F)" = "$LOOP_DAY" || exit 75
unset LOOP_SLOT LOOP_DAY
'''
    return source.replace(anchor, capture + anchor).replace(boundary, boundary + limit)


def check(base, lane):
    subprocess.run(["/bin/bash", "-n"], input=adapter(base, lane).encode(), check=True)
    blob = subprocess.check_output(["git", "-C", base / "repo", "show", HARNESS], timeout=15)
    if hashlib.sha256(blob).hexdigest() != BLOB:
        raise ValueError("trusted harness changed")
    identity(base)


def preflight(base, lane):
    check(base, lane)
    subprocess.run(["systemctl", "--user", "is-active", "--quiet", "codex-desktop-ipv4.service"],
                   check=True, timeout=10)
    _, expected = identity(base)
    gh = base / "dev0-schedule/bin/gh"
    env = {"PATH": "/usr/bin:/bin", "HOME": str(base.parents[2]),
           "GH_CONFIG_DIR": str(base / "github-auth"), "GH_PROMPT_DISABLED": "1"}
    user = subprocess.check_output([gh, "api", "user", "--jq", ".id"], env=env,
                                   stderr=subprocess.DEVNULL, timeout=30)
    if user.strip() != expected:
        raise ValueError("identity mismatch")


def launch(base, slot, lane, day):
    # Save the exact adapter for audit. The brief never enters shell source or argv.
    script = slot / "adapter"
    script.write_text(adapter(base, lane))
    env = {**os.environ, "LOOP_SLOT": str(slot), "LOOP_DAY": day}
    return subprocess.run(["/bin/bash", script, lane, "production"], env=env).returncode


def one_turn(path, thread):
    timeline = []
    with path.open() as stream:
        for line in stream:
            if line.strip():
                event = json.loads(line)
                kind = event["type"]
                if kind == "thread.started" and event.get("thread_id") != thread:
                    return False
                if kind in ("thread.started", "turn.started", "turn.completed", "turn.failed", "error"):
                    timeline.append(kind)
    return timeline in (["thread.started", "turn.completed"],
                        ["thread.started", "turn.started", "turn.completed"])


def reconcile(base, slot, lane, code, offered):
    unknown = {"phase": "unknown", "exit": code}
    if code != 0:
        return unknown
    try:
        runs = base / "dev0-schedule/runs"
        name = (slot / "work").read_text().strip()
        if not re.fullmatch(re.escape(str(runs / lane)) + r"\.[0-9a-zA-Z]{6}", name):
            return unknown
        work = runs / name
        thread = (work / "thread_id").read_text().strip()
        if work.is_symlink() or not THREAD.fullmatch(thread):
            return unknown
        if thread != (work / "allocated.txt").read_text().strip():
            return unknown
        if not one_turn(work / "events.jsonl", thread):
            return unknown
        final = (work / "final.md").read_text().strip()
        if not final:
            return unknown
        report = receipt(final, offered, lane)
        return {"phase": "reported" if report else "unreported", "exit": code, "report": report}
    except (OSError, ValueError, KeyError, TypeError, RecursionError):
        return unknown
