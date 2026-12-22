# Maintaining Limo UI

The [project instructions](../AGENTS.md) extend ECC with product-specific
checks. The [maintenance skill](../skills/limo-maintenance/SKILL.md) describes
the workers and recovery protocol. The existing PR worker is the only writer
for authorized integration. GitHub Actions verifies the candidate without
an agent credential. The local Codex schedule is separate from CI.

## Operator commands

Use Node 24 and a GitHub CLI session with read access to the repository,
Issues, PRs and Actions. From a trusted checkout, run any command independently.
The helper does not require npm dependencies. Use `--silent` for JSON output.

| Command | Result |
| --- | --- |
| `npm run --silent maintenance -- prs` | Open PRs in dependency order, Draft and external flags, head and reported base SHAs |
| `npm run --silent maintenance -- issues` | Open Issues and recently closed follow-ups with comment fingerprints and patch hints |
| `npm run --silent maintenance -- issues 2026-12-15` | Backfill closed updates from Shanghai midnight on that date, still include all open items |
| `npm run --silent maintenance -- daily` | Previous complete Shanghai day, including main commits, Issue activity, merged PR numbers and CI runs needing attention |
| `npm run --silent maintenance -- daily 2026-12-17` | Replay a completed day |
| `npm run --silent maintenance -- promote < incidents.json` | Rule names with independent incidents on at least three different dates |
| `npm run test:maintenance` | Offline routing, date, API and CLI tests with coverage thresholds |

The helper uses paginated GET requests to one repository. It does not execute
or print user prose. A nonzero exit means the report is incomplete. Check
access, rate limits and failed pages before retrying. PR listing base SHAs
can lag main. Always refresh the actual refs. Commit wording flags only guide
inspection. Reopened Issues can lose an earlier closure timestamp. Daily
commit times do not establish when a change reached main. Review merged PRs
and the Issue timeline when reconstructing incidents. CI runs are grouped by
creation time, including pending and cancelled runs.

## Local schedules

| Lane | Asia/Shanghai | Private output in the worker's task directory |
| --- | --- | --- |
| PR | Hourly at minute 00 | Existing review memory and evidence, respecting Draft and dependency gates |
| Issues | Hourly at minute 20 | `issues/<number>/<main-sha>/` with reply draft, verification and patch when applicable |
| Retrospective | Daily at 00:45 | `daily/YYYY-MM-DD.md`, `incidents.json` and review proposals |

These are local Codex jobs. Cloning the project does not create them. To
recover after downtime, use the last successful cursor, reconcile pending
items, and backfill missing days. Do not start a second writer for the same
lane. Keep private records outside the repository. The Issue and daily jobs
have no remote write permissions in their instructions.

Each incident in the private JSON array has shape
`{"rule":"gallery-count","day":"2026-12-18","sha":"<40 lowercase hex characters>"}`.
Use a verified causal commit, not a retry or follow-up commit. Each distinct
incident counts once. Review a proposed guard by breaking the guarantee in a
disposable copy. Add confirmed cases to [lessons](lessons.md) through review.

## Verification

Use the lockfile in a fresh Node 24 checkout. The [verification workflow](../.github/workflows/pr-ci.yml)
runs on PRs and before [Pages](../.github/workflows/pages.yml) builds the
deployment. Only the deployment job receives Pages write permissions. A
repository administrator controls required checks separately.

Until this harness lands, run its helper tests in the pinned trusted snapshot
and use the target project's existing checks on the target tree. Do not copy
Draft code into other candidates or block an older base on a missing new script.
Once the checks land, removing a gate is a change requiring explicit review.

1. Run `npm ci --ignore-scripts`, `npm run test:maintenance` and
   `npm run coverage -- --maxWorkers=2`. Library statements, branches, functions
   and lines each require 80%. The maintenance suite enforces 80% for lines,
   branches and functions separately from the library.
2. Run `npm run roadmap` and inspect `git diff --exit-code HEAD -- docs/roadmap.md`
   in a clean candidate. If a change is needed, review and commit the corrected
   file before repeating the check.
3. Install Chromium with `./node_modules/.bin/playwright install chromium`.
   Use `LIMO_TEST_LIVE=0 LIMO_TEST_PORT=<free-port> npm run e2e -- --workers=2`.
   Playwright starts a production preview after typechecking and building
   the library, site and offline page. For dev entry changes also start a
   private Vite server and run `npm run check:dev` with the matching `LIMO_PORT`.
4. Run `npm run check:package`. Confirm any new public symbols, declarations
   and CSS separately. For visual changes, check Soft in light and dark,
   224–364 px containers and wide layouts, keyboard, pointer, touch, long text,
   reduced motion, interrupted transitions and focus restoration. Distinguish
   browser emulation from real-device verification.
5. Record base, head and tested tree, the failing assertion on old behavior,
   restored result, unaffected neighbor, remaining uncertainty and reviewer
   findings. Attach the evidence to the handoff. Never infer success from a
   scheduled run, an unrelated green check or a deployment alone.

## Cloud preflight and recovery

Before cloud work, check the selected environment's observed network policy,
repository access, checkout, remote, current main SHA, worktree and existing
branches and PRs. Use the intended client to test required destinations. A
proxy 403 can be a destination-policy denial, not a GitHub permission error:
stop and report the exact host and error. Do not bypass policy or blindly retry
403. Ask an environment owner to review the smallest necessary host grants;
retain existing required grants. The [Cloud environment guide](https://learn.chatgpt.com/docs/environments/cloud-environments#connect-to-services)
explains saving and republishing settings. Verify a new task after publication;
existing tasks retain their state. The current host-based policy covers all
methods and paths, so a host grant is not a GET/HEAD-only grant.

For site checks, `limoui.com` is the observed denied host. For the locked
Playwright version, run `./node_modules/.bin/playwright install --dry-run chromium`
to inspect current download hosts and use the official installer during setup.
The observed blocked host was `cdn.playwright.dev`; the installer also lists
`playwright.download.prss.microsoft.com` as an FFmpeg fallback. Chrome for
Testing may redirect to `storage.googleapis.com`: verify the actual redirect
before requesting that additional host. Do not grant wildcard or unrestricted
access. Prepare the matching browser binaries and system dependencies in the
published environment, using the same `PLAYWRIGHT_BROWSERS_PATH` for setup and
tasks when configuring a shared cache. Recheck after Playwright or the lockfile
changes. A system Chromium smoke test is useful evidence, but is not a pass for
the required suite with Playwright's matching browser.

For an uncertain push or PR creation, first read the remote branch SHA and
query PRs by head and base, including closed PRs. If the branch has the intended
SHA, the push succeeded; if the intended PR with that head SHA and base exists,
record its URL. Do not repeat a completed write. If the branch has a different
SHA, the PR is ambiguous, or the read fails, stop and investigate; never
force-push to resolve uncertainty. Only when reads establish the write did not
happen may a transient error such as a temporary HTTP 503 be retried. Inspect
the response: a proxy size-limit error requires fixing the cause, not retries.
Use bounded exponential
backoff with jitter (for example, at most three total attempts), rechecking
remote state after each uncertain result. Respect `Retry-After` when supplied.
Stop on permission errors, policy denials, persistent failures or ambiguous
state and report the error and verified state. Never recreate the commit just to
retry a push.
