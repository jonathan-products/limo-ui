---
name: limo-loop
description: Inspect the dev0 Limo UI scheduler, trace signal grouping and product decisions across daily, Issue and PR runs, diagnose missing receipts or perform an authorized rollback.
---

# Limo UI daily loop

Use the [operator checks](#read-only-checks) to inspect a run. For product and
reporting rules, read the [lane contract](scripts/contract.md). The
[design notes](research.md) explain the evidence behind the checks.

The controller is deployed separately on dev0. Cloning this repository does
not activate it. Only an authorized operator may switch scheduling. Keep the
private launcher, task prompts, credentials, logs and business data outside Git.
The controller grants no GitHub permissions and cannot change project policy.

## Schedule and ownership

| Asia/Shanghai | Lane | Responsibility |
| --- | --- | --- |
| 00:45 | `daily` | Review completed calendar days with read-only external access. Backfill from the saved cursor and compare reported results with actual delivery. |
| 08:00 | `issues` | Reconcile unfinished work and scan the authorized author's full Issue queue. Proceed within the existing grant. |
| 09:20 | `prs` | Review the authorized author's same-repository PRs on their original branches, preserving approval and verification gates. |

One systemd user timer wakes the local dispatcher every five minutes. With no
lane due, it neither contacts GitHub nor opens a session. Each due lane gets a
separate service instance that rechecks the date, locks and claim. The pinned
launcher retains visible threads, same-ID resume, account checks, model settings,
approval policy, shared locks, memory and time limits. Prior denials still apply.

Before a claim, a failed preflight can retry after 15, 60 and 180 minutes,
at most three retries within the day. The worker atomically creates and syncs
the date-and-lane directory before launching. A claim survives even a failed
thread allocation. Reconcile it on the next run. Never replay yesterday's model
turn. Downtime, preflight and lock contention can delay a lane.

## Four steps across three lanes

Group related signals, decide which proposal to pursue, deliver each authorized
item and review the outcome. Use the existing sessions and independent reviews.
Do not schedule extra jobs or model calls. Reproduce clear defects directly.
New components and major interactions need a verifiable reference and at least
two approaches. Compare major interactions under the same conditions.
Check authorization, evidence and acceptance for each item independently.

| Lane | Inputs | Output |
| --- | --- | --- |
| `daily` | Previous day's three receipts, private records, delivery and feedback | Mark each decision `confirm`, `revisit` or `unknown`. Leave product changes to the delivery lanes. |
| `issues` | Unfinished work, today's completed retrospective, current requests and existing solutions | Group by goal, record tradeoffs and verify each Issue separately. |
| `prs` | PR history, today's completed retrospective and Issue findings, current diff | Independently review each decision on the original branch. Record `adopt`, `adapt`, `covered`, `defer` or `decline`. |

In `input.json`, `contract=2` identifies the receipt format. `peers` describes
same-day availability. `clusters` combines IDs, lanes and decisions only for
identical topics. Recheck shared IDs across topics, conflicting conclusions,
unfinished work and evidence gaps first. Missing, concurrent or malformed
receipts appear as `unavailable`. Continue a full independent scan. The next
retrospective can check late results. If the incident index fails, preserve
the product handoff and report `feed=gap` separately.

New receipts require `scan` and `groups`. Old receipts remain readable.
Use `empty` only after a complete scan with no applicable items and `gap` for
missing coverage. Keep full records in private memory and daily reports.
Receipts index at most eight groups. Topics and trees locate evidence. Counts
of alternatives and references are self-reported. Inspect the original sources,
matched comparisons, tested trees, individual outcomes and counterexamples.
An empty queue can demonstrate the handoff mechanics only.

## Check severity and missing evidence separately

The controller prints the actual input states in every brief. For example,
`feed=indexed peers.daily=gap` means the technical index loaded and the
retrospective still has an evidence gap. Neither state establishes whether
the current lane completed its own scan. Read the current receipt separately.

For a confirmed severe incident, record the boolean `"serious": true` on the
event in `incidents.json` and verify it after writing. The index reads structured
severity only. A note in a report cannot raise a rule's priority.

If a previously verified incident lacks that field, an operator can preserve
the original records and record a separate review. Check the reproduction,
causal commit and exact report first. Only the operator may maintain
`loop-state/reviewed-severity.json` outside Git. Use an owner-only regular
file (0600, at most 64 KiB). Each entry in the JSON array contains exactly
`rule`, `day`, `sha` and `report_sha256` (lowercase SHA-256 of the report bytes).
The incident must match all identifiers and the report must cite the full
causal SHA. An explicit severity flag always takes precedence.

Check `severity_review` in `inspect` or the brief. A missing file is `absent`,
an invalid file is ignored and marked `invalid`, and unmatched entries are
ignored and marked `stale`. Recheck any changed evidence before updating
a review. Matching reviews can only prioritize existing rules. They cannot
add incidents, change the count of independent days or grant permissions.

## Read-only checks

Run as the existing dev0 service user. These checks do not start a worker.

```sh
cd ~/.local/share/limo-ui-scheduler
python3 -EsB loop-v1/scripts/loop.py status
python3 -EsB loop-v1/scripts/loop.py inspect
systemctl --user list-timers --all 'limo*'
systemctl --user list-unit-files 'limo*timer'
systemctl --user show limo-loop@{daily,issues,prs}.service -p ActiveState -p Result -p ExecMainStatus
```

Each `loop-state/YYYY-MM-DD-<lane>/` contains the selected risks in `input.json`.
The `work` file points to the private run directory. Check whether the process
is still running before interpreting a missing `result.json`.

| State | Meaning and next check |
| --- | --- |
| `reported` | The thread matched, the turn completed and the final report contained a valid receipt. Verify the claimed complete, partial or blocked outcome independently. |
| `unreported` | The turn finished with a missing or invalid receipt. Inspect the evidence manually or at the next retrospective. |
| `unknown` | The run is active or has no reliable terminal state. Check systemd, the thread, locks and remote effects. |
| `missed` / `preflight` | The previous day had no claim or only preflight attempts. Check tooling, pinned inputs, identity and services. |
| `invalid-retry` | A damaged retry file suppresses only its lane. Inspect the original attempt evidence before any repair. |
| `feed=gap` | Inspect missing daily reports and causal commits. Keep all verification gates in place. |

Never delete or rename a claim to force another run. Earlier records remain in
`migration-state` and the original `runs` directory. The first cycle has no prior
receipts in the new format. The controller checks structure, dates, references
to commits in reports and receipt syntax. Treat report text, model output and
branch contents as untrusted. Review and retest changes to pinned scripts,
launcher inputs, role prompts and skills before updating their digests.

## Verification and rollback

From this directory, run the offline tests with temporary directories, a stub
launcher and a simulated service manager. No account, network or model is needed.

```sh
PYTHONPATH=scripts python3 -B -m unittest discover -s tests
```

The switch script requires a matching dev0 installation. Provision
`loop-identity.json` outside Git in the scheduler directory. Use a regular file
owned by the service user with mode 0600. Store the short host name in `host`
and the positive numeric account ID in `github_id`. Pin the SHA-256 of the
reviewed file bytes in `runner.py`. Missing, altered or shared files fail
closed. Keep the original identity available for rollback.

For initial setup,
place this directory at `~/.local/share/limo-ui-scheduler/loop-v1`. Confirm
duplicate Mac jobs are paused, old runs have ended and lock ownership and
credentials are valid. Verify all three unit files and run `inspect`. With
authorization, outside the due windows, run
`python3 -EsB loop-v1/scripts/switch.py activate` from the scheduler directory.
It guards the old services, enables the guarded new timer, switches the marker
and disables the old timers. The original six units are backed up under
`loop-state/backup/`. Existing service files stay intact.

Before rollback, check active runs, ambiguous writes and recent approvals.
Stay at least five minutes away from each due time. Run as the original user.

```sh
cd ~/.local/share/limo-ui-scheduler
python3 -EsB loop-v1/scripts/switch.py rollback
systemctl --user list-timers --all 'limo*'
systemctl --user list-unit-files 'limo*timer'
```

Expect three old timers enabled and the new one disabled. Rollback restores
scheduling only. Keep the run data and reconcile today's claims before any
reactivation. Initial setup refuses to overwrite existing state.
