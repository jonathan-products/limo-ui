"""One local wakeup, at most one reserved model turn per lane per Shanghai day."""
import fcntl
import json
import math
import os
import subprocess
import sys
import tempfile
from contextlib import contextmanager
from datetime import date, datetime, timedelta
from pathlib import Path

from learning import iso, read_index, select, receipt
from product import LANES, relay
from runner import SH, check, launch, preflight, reconcile

TIMES = {"daily": "00:45", "issues": "08:00", "prs": "09:20"}
RETRY = (900, 3600, 10800)
BASE = Path.home() / ".local/share/limo-ui-scheduler"


def flush_dir(path):
    fd = os.open(path, os.O_RDONLY)
    try:
        os.fsync(fd)
    finally:
        os.close(fd)


def save(path, value):
    with tempfile.NamedTemporaryFile("w", dir=path.parent, delete=False) as out:
        json.dump(value, out, sort_keys=True)
        out.flush()
        os.fsync(out.fileno())
    os.replace(out.name, path)
    flush_dir(path.parent)


@contextmanager
def exclusive(state, name="control"):
    with (state / f"{name}.lock").open("a") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            yield False
            return
        yield True


def attempts(slot):
    path = slot.with_suffix(".retry")
    if not os.path.lexists(path):
        return {"tries": 0, "after": 0}
    invalid = {"tries": len(RETRY) + 1, "after": 0, "reason": "invalid-retry"}
    if path.is_symlink() or not path.is_file():
        return invalid
    try:
        saved = json.loads(path.read_text())
        tries, after = saved["tries"], saved["after"]
        if type(tries) is not int or not 1 <= tries <= len(RETRY) + 1:
            return invalid
        if type(after) not in (int, float) or not math.isfinite(after) or after <= 0:
            return invalid
        return saved
    except (OSError, ValueError, TypeError, KeyError, OverflowError, RecursionError):
        return invalid


def due(state, now):
    day = now.date().isoformat()
    if day < iso((state / "start").read_text().strip()):
        return []
    def ready(lane):
        slot = state / f"{day}-{lane}"
        if now.strftime("%H:%M") < TIMES[lane] or os.path.lexists(slot):
            return False
        info = attempts(slot)
        return info["tries"] <= len(RETRY) and now.timestamp() >= info["after"]
    return [lane for lane in TIMES if ready(lane)]


def history(state, lane, day):
    expected = (date.fromisoformat(day) - timedelta(days=1)).isoformat()
    return snapshot(state, lane, expected)


def snapshot(state, lane, expected):
    slot = state / f"{expected}-{lane}"
    if not slot.exists():
        if slot.with_suffix(".retry").exists():
            return {"day": expected, "phase": "preflight"}
        if expected < iso((state / "start").read_text().strip()):
            return None
        return {"day": expected, "phase": "missed"}
    unknown = {"day": expected, "phase": "unknown"}
    try:
        result = json.loads((slot / "result.json").read_text())
        phase = result["phase"]
        if phase == "unreported":
            return {**unknown, "phase": phase}
        if phase == "reported" and result.get("exit", 0) == 0:
            inputs = json.loads((slot / "input.json").read_text())
            eligible = [r["rule"] for r in inputs["rules"]]
            version = inputs.get("contract", 1)
            if type(version) is not int or version not in (1, 2):
                return unknown
            valid = receipt("LOOP_RESULT " + json.dumps(result["report"]), eligible,
                            lane if version == 2 else None)
            if valid:
                return {**unknown, "phase": phase, "report": valid}
    except (OSError, ValueError, TypeError, KeyError, AttributeError, RecursionError):
        return unknown
    return unknown


def daily_root(base):
    records = [p.parent for p in (base / "migration-state").glob("*/incidents.json")
               if p.is_file() and not p.is_symlink() and not p.parent.is_symlink()]
    if len(records) != 1:
        raise ValueError("expected one private incident archive")
    return records[0]


def risk_index(base, day):
    return read_index(daily_root(base), day, base / "loop-state/reviewed-severity.json")


def brief(base, lane, day):
    state = base / "loop-state"
    previous = {key: history(state, key, day) for key in TIMES if lane == "daily" or key == lane}
    peers = {key: snapshot(state, key, day) for key in LANES[lane]}
    common = {"previous": previous, **relay(lane, previous if lane == "daily" else peers)}
    try:
        rules, review = risk_index(base, day)
        return {**common, "feed": "indexed", "severity_review": review, "rules": select(rules, day),
                "total": len(rules), "proposals": sum(r["days"] >= 3 for r in rules)}
    except (OSError, ValueError, RecursionError):
        return {**common, "feed": "gap", "rules": []}


def prompt(base, lane, data):
    text = (Path(__file__).with_name("contract.md")).read_text()
    path = daily_root(base) / "daily" if data.get("feed") == "indexed" else "unverified"
    role = {
        "daily": (
            "Review completed days only. Keep external access read-only. Reconcile timeouts, missing "
            "receipts, product decisions and delivered trees. Do no development or prototyping. "
            "Use confirm for a supported decision with a verified tree, revisit for reassessment "
            "or unknown for insufficient evidence. Count only historical options and sources you verified. "
            "Check interceptions, misses and neighboring controls. Add only confirmed technical incidents "
            "to incidents.json. Include the rule and causal SHA in the daily report. For severe incidents "
            'write the JSON boolean "serious": true on the incident itself, even on the first day. '
            "Read back the saved event and verify the flag by rule, day and SHA before reporting. "
            "Run the existing promote check on the full history. Draft "
            "proposals for three distinct days and leave adoption to review."
        ),
        "issues": (
            "Read today's retrospective first. Connect all relevant Issues and existing PRs by goal. "
            "Each group needs an Issue ID in issues. Confirm ownership before acting within scope. "
            "Record acceptance and closure evidence separately for each Issue."
        ),
        "prs": (
            "Review today's retrospective and completed Issue decisions. Challenge each choice against "
            "the actual diff. Each group needs a PR ID in prs. Independently assess the design, needed "
            "changes and compatibility commitments. Work only on the authorized original branch. "
            "Do not take over Issues without a PR."
        ),
    }[lane]
    if lane != "daily":
        role += (" Use adopt for the proposed solution, adapt for a revised approach, covered for "
                 "existing behavior, defer for pending or blocked work, or decline for rejection. "
                 "The first three require a tested tree. To adopt or adapt a new component or major "
                 "interaction, verify at least two options and one external reference. Defer unfinished "
                 "verification. Consult the report for each relevant rule's latest date and run fresh checks.")
    labels = [f"feed={data.get('feed', 'unknown')}"]
    peers = [f"peers.{key}={value}" for key, value in data.get("peers", {}).items()]
    facts = " ".join(labels + peers)
    details = json.dumps(data, separators=(",", ":"))
    return (f"\n\n{text}\nLane {lane}. {role}\nVerified input states: {facts}\n"
            f"Private daily reports directory {path}\n{details}\n")


def reserve(base, slot, lane, day, data):
    slot.mkdir(mode=0o700)
    flush_dir(slot.parent)
    save(slot / "input.json", data)
    (slot / "brief").write_text(prompt(base, lane, data))
    code = launch(base, slot, lane, day)
    result = reconcile(base, slot, lane, code, [r["rule"] for r in data.get("rules", [])])
    save(slot / "result.json", result)
    print(json.dumps({"slot": slot.name, "feed": data.get("feed"), **result}), flush=True)
    if result["phase"] != "reported":
        raise RuntimeError("incomplete turn or receipt, slot retained")
    return True


def dispatch(base, now):
    state = base / "loop-state"
    with exclusive(state) as acquired:
        if not acquired or not (state / "active").is_file():
            return False
        units = [f"limo-loop@{lane}.service" for lane in due(state, now)]
        if units:
            subprocess.run(["systemctl", "--user", "start", "--no-block", *units],
                           check=True, timeout=15)
        return bool(units)


def tick(base, now, lane):
    state = base / "loop-state"
    with exclusive(state, lane) as acquired:
        if not acquired or not (state / "active").is_file():
            return False
        if lane not in due(state, now):
            return False
        day = now.date().isoformat()
        slot = state / f"{day}-{lane}"
        try:
            preflight(base, lane)
            data = brief(base, lane, day)
        except Exception as exc:
            count = attempts(slot)["tries"]
            wait = RETRY[count] if count < len(RETRY) else 86400
            save(slot.with_suffix(".retry"), {"tries": count + 1, "after": now.timestamp() + wait,
                                              "reason": type(exc).__name__})
            raise
        # Reservation precedes the only path to the model. Never retry a claimed slot.
        return reserve(base, slot, lane, day, data)


def status(base, now):
    state = base / "loop-state"
    day = now.date().isoformat()
    tomorrow = (now.date() + timedelta(days=1)).isoformat()
    return {"day": day, "active": (state / "active").is_file(), "due": due(state, now),
            "first": (state / "start").read_text().strip(),
            "attempts": {lane: attempts(state / f"{day}-{lane}") for lane in TIMES},
            "today": {lane: history(state, lane, tomorrow)
                      for lane in TIMES if (state / f"{day}-{lane}").exists()},
            "feedback": brief(base, "daily", day)}


def main(args):
    now = datetime.now(SH)
    if args == ["tick"]:
        return dispatch(BASE, now)
    if len(args) == 2 and args[0] == "run" and args[1] in TIMES:
        return tick(BASE, now, args[1])
    if args == ["status"]:
        print(json.dumps(status(BASE, now), indent=2))
        return
    if args == ["inspect"]:
        for lane in TIMES:
            check(BASE, lane)
        day = now.date().isoformat()
        rules, review = risk_index(BASE, day)
        print(json.dumps({"rules": len(rules), "causes": sum(r["causes"] for r in rules),
                          "severity_review": review,
                          "urgent": [r["rule"] for r in rules if r["level"] == "urgent"],
                          "proposals": [r["rule"] for r in rules if r["days"] >= 3]}))
        return
    raise SystemExit("choose inspect, status or tick")


if __name__ == "__main__":
    os.umask(0o077)
    main(sys.argv[1:])
