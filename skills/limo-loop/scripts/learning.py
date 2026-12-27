"""Only constrained evidence crosses from one run to the next, never report prose."""
import hashlib
import json
import os
import stat
import re
from datetime import date
from itertools import groupby

from product import valid_product

HASH = re.compile(r"[a-f0-9]{40}")
RULE = re.compile(r"[a-z][a-z0-9-]{1,63}")
LEVELS = ("urgent", "candidate", "watch")


def match(pattern, value):
    return isinstance(value, str) and pattern.fullmatch(value) is not None


def iso(value):
    if not isinstance(value, str) or date.fromisoformat(value).isoformat() != value:
        raise ValueError("invalid calendar date")
    return value


def checked(event, today):
    if not isinstance(event, dict) or not match(RULE, event.get("rule")):
        raise ValueError("invalid rule")
    if not match(HASH, event.get("sha")) or iso(event.get("day")) >= today:
        raise ValueError("invalid incident")
    if not isinstance(event.get("serious", False), bool):
        raise ValueError("invalid severity")
    return event


def collapse(rule, rows):
    causes = {sha: min(e["day"] for e in group) for sha, group in groupby(rows, key=lambda e: e["sha"])}
    days = len(set(causes.values()))
    serious = any(e.get("serious") for e in rows)
    level = "urgent" if serious else ("candidate" if days >= 3 else "watch")
    latest = max(causes.values())
    sha = min(sha for sha, day in causes.items() if day == latest)
    return dict(rule=rule, level=level, days=days, causes=len(causes), latest=latest, sha=sha)


def summarize(events, today):
    iso(today)
    if not isinstance(events, list):
        raise ValueError("expected incident list")
    data = sorted((checked(e, today) for e in events), key=lambda e: (e["rule"], e["sha"]))
    rules = [collapse(k, list(v)) for k, v in groupby(data, key=lambda e: e["rule"])]
    return sorted(rules, key=lambda r: (LEVELS.index(r["level"]),
                                        -date.fromisoformat(r["latest"]).toordinal(), r["rule"]))


def review_key(item, digest):
    return item["rule"], item["day"], item["sha"], digest


def read_reviews(path, today):
    """Only a reviewed local record can fill a missing flag in an immutable ledger."""
    if path is None:
        return frozenset(), "absent"
    try:
        fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
        with os.fdopen(fd, "rb") as stream:
            info = os.fstat(stream.fileno())
            if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or info.st_mode & 0o077:
                raise ValueError("expected private reviews")
            raw = stream.read(65537)
        if len(raw) > 65536:
            raise ValueError("oversized reviews")
        items = json.loads(raw, object_pairs_hook=unique_fields)
        if not isinstance(items, list):
            raise ValueError("expected a list of reviews")
        for row in items:
            checked(row, today)
            if set(row) != {"rule", "day", "sha", "report_sha256"} or not re.fullmatch(
                    r"[a-f0-9]{64}", row["report_sha256"]):
                raise ValueError("invalid review")
        return frozenset(review_key(r, r["report_sha256"]) for r in items), "verified"
    except FileNotFoundError:
        return frozenset(), "absent"
    except (OSError, ValueError, TypeError, RecursionError):
        return frozenset(), "invalid"


def read_index(root, today, review_path=None):
    events = json.loads((root / "incidents.json").read_text(), object_pairs_hook=unique_fields)
    iso(today)
    if not isinstance(events, list):
        raise ValueError("expected incident list")
    days = sorted({checked(e, today)["day"] for e in events})
    reviews, status = read_reviews(review_path, today)
    indexed = []
    for day in days:
        path = root / "daily" / (day + ".md")
        if not path.is_file() or path.is_symlink():
            raise ValueError("missing incident report")
        raw = path.read_bytes()
        digest = hashlib.sha256(raw).hexdigest()
        # A prefix locates evidence. Report prose cannot change severity or permissions.
        refs = re.findall(r"(?<![a-f0-9])[a-f0-9]{7,40}(?![a-f0-9])", raw.decode())
        records = [e for e in events if e["day"] == day]
        if any(not any(e["sha"].startswith(ref) for ref in refs) for e in records):
            raise ValueError("missing incident reference")
        verified = {review_key(e, digest) for e in records if e["sha"] in refs}
        explicit = {review_key(e, digest) for e in records if "serious" in e}
        matches = (reviews & verified) - explicit
        indexed.extend({**e, "serious": True}
                       if review_key(e, digest) in matches
                       else e for e in records)
        reviews = reviews - verified
    return summarize(indexed, today), "stale" if reviews else status


def read_rules(root, today):
    return read_index(root, today)[0]


def select(rules, day):
    """Keep the two newest signals and rotate through the tail in a bounded brief."""
    priority = [r for r in rules if r["level"] != "watch"]
    watch = [r for r in rules if r["level"] == "watch"]
    fixed = (priority + watch[:2])[:6]
    tail = [r for r in rules if r not in fixed]
    offset = date.fromisoformat(day).toordinal() % max(1, len(tail))
    return (fixed + tail[offset:] + tail[:offset])[:8]


def valid_observation(item, offered):
    if not isinstance(item, dict) or set(item) != {"rule", "result", "tree"}:
        return False
    if not match(RULE, item["rule"]) or item["rule"] not in offered:
        return False
    if item["result"] == "unverified":
        return item["tree"] is None
    return item["result"] in ("clear", "caught") and match(HASH, item["tree"])


def unique_fields(pairs):
    result = dict(pairs)
    if len(pairs) != len(result):
        raise ValueError("duplicate field")
    return result


def receipt(text, offered, lane=None):
    lines = [s for s in text.splitlines() if s.startswith("LOOP_RESULT ")]
    if len(lines) != 1 or len(lines[0]) > 8192 or text.rstrip().splitlines()[-1] != lines[0]:
        return None
    try:
        payload = json.loads(lines[0][12:], object_pairs_hook=unique_fields)
    except (ValueError, RecursionError):
        return None
    if not isinstance(payload, dict):
        return None
    if lane is not None:
        if not valid_product(payload, lane, RULE, HASH):
            return None
    elif set(payload) != {"status", "observations"}:
        return None
    items = payload["observations"]
    if payload["status"] not in ("complete", "partial", "blocked"):
        return None
    if not isinstance(items, list) or not all(valid_observation(i, offered) for i in items):
        return None
    if len({item["rule"] for item in items}) != len(items):
        return None
    return payload
