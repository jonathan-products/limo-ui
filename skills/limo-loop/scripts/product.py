"""Constrained product evidence. Topic joins are hints, never authorization."""
from itertools import groupby

LANES = {"daily": (), "issues": ("daily",), "prs": ("daily", "issues")}
KINDS = ("bug", "polish", "component", "interaction", "policy")
REVIEW = ("confirm", "revisit", "unknown")
DELIVERY = ("adopt", "adapt", "covered", "defer", "decline")
PROVED = ("adopt", "adapt", "covered", "confirm")
FIELDS = {"topic", "issues", "prs", "kind", "decision", "options", "sources", "tree"}


def numbers(items):
    return (isinstance(items, list) and len(items) <= 16
            and all(type(n) is int and 0 < n < 2**31 for n in items)
            and len(set(items)) == len(items))


def valid_group(row, lane, rule, full_hash):
    if not isinstance(row, dict) or set(row) != FIELDS:
        return False
    if not isinstance(row["topic"], str) or not rule.fullmatch(row["topic"]):
        return False
    issues, prs = row["issues"], row["prs"]
    if not numbers(issues) or not numbers(prs) or set(issues).intersection(prs):
        return False
    if not (issues or prs) or (lane != "daily" and not row[lane]):
        return False
    kind, choice, tree = row["kind"], row["decision"], row["tree"]
    if kind not in KINDS or choice not in (REVIEW if lane == "daily" else DELIVERY):
        return False
    if any(type(n) is not int or not 0 <= n <= 99 for n in (row["options"], row["sources"])):
        return False
    if tree is not None and (not isinstance(tree, str) or not full_hash.fullmatch(tree)):
        return False
    if choice in PROVED and tree is None:
        return False
    if choice in ("adopt", "adapt") and kind in ("component", "interaction"):
        return row["options"] >= 2 and row["sources"] > 0
    return True


def valid_product(payload, lane, rule, full_hash):
    if lane not in LANES or set(payload) != {"status", "observations", "scan", "groups"}:
        return False
    groups, scan = payload["groups"], payload["scan"]
    if not isinstance(groups, list) or len(groups) > 8:
        return False
    if scan == "gap":
        if payload["status"] == "complete":
            return False
    elif scan != ("ok" if groups else "empty"):
        return False
    if not all(valid_group(g, lane, rule, full_hash) for g in groups):
        return False
    return len({g["topic"] for g in groups}) == len(groups)


def _cluster(topic, entries, overlaps):
    records = [{"lane": lane, **group} for lane, group in entries]
    issues = sorted({i for r in records for i in r["issues"]})
    prs = sorted({i for r in records for i in r["prs"]})
    choices = {r["decision"] for r in records}
    recheck = (topic in overlaps or bool(set(issues).intersection(prs))
               or len({r["kind"] for r in records}) > 1
               or bool(choices.intersection(("unknown", "revisit", "defer")))
               or ("decline" in choices and bool(choices.intersection(PROVED))))
    return {"topic": topic, "issues": issues, "prs": prs, "recheck": recheck,
            "sources": sorted(r["lane"] for r in records),
            "decisions": {r["lane"]: r["decision"] for r in records}}


def relay(lane, snapshots):
    """Only accept validated snapshots from the controller. No network, LLM or writes."""
    reports = {key: (value or {}).get("report") or {} for key, value in snapshots.items()}
    peers = {key: reports.get(key, {}).get("scan", "unavailable") for key in LANES[lane]}
    entries = sorted(((key, g) for key, r in reports.items() for g in r.get("groups", [])),
                     key=lambda e: e[1]["topic"])
    # One PR may serve different needs. Surface competing claims without transitive merging.
    ids = [(n, g["topic"]) for _, g in entries for n in g["issues"] + g["prs"]]
    by_id = groupby(sorted(ids), key=lambda pair: pair[0])
    shared = [{topic for _, topic in rows} for _, rows in by_id]
    overlaps = {topic for topics in shared if len(topics) > 1 for topic in topics}
    incomplete = {g["topic"] for key, g in entries if reports[key]["status"] != "complete"}
    groups = [_cluster(topic, list(rows), overlaps | incomplete)
              for topic, rows in groupby(entries, key=lambda e: e[1]["topic"])]
    return {"contract": 2, "peers": peers, "clusters": sorted(groups, key=lambda g: not g["recheck"])}
