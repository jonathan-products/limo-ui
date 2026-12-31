# Maintaining Limo UI

The [project instructions](../AGENTS.md) extend ECC with product-specific
checks. Visual and motion contracts live in [DESIGN.md](../DESIGN.md) and
[MOTIONS.md](../MOTIONS.md). The [maintenance skill](../skills/limo-maintenance/SKILL.md) describes
the workers and recovery protocol. The existing PR worker is the only writer
for authorized integration. GitHub Actions verifies the candidate without
an agent credential. The [dev0 scheduler](../skills/limo-loop/SKILL.md) runs independently of CI.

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
| `(cd skills/limo-loop && PYTHONPATH=scripts python3 -B -m unittest discover -s tests)` | Offline scheduler, recovery and receipt tests on Unix with Python 3.9+ and Shanghai time zone data |

The helper uses paginated GET requests to one repository. It does not execute
or print user prose. A nonzero exit means the report is incomplete. Check
access, rate limits and failed pages before retrying. PR listing base SHAs
can lag main. Always refresh the actual refs. Commit wording flags only guide
inspection. Reopened Issues can lose an earlier closure timestamp. Daily
commit times do not establish when a change reached main. Review merged PRs
and the Issue timeline when reconstructing incidents. CI runs are grouped by
creation time, including pending and cancelled runs.

## Daily schedule on dev0

| Lane | Asia/Shanghai | Private output in the worker's task directory |
| --- | --- | --- |
| Retrospective | 00:45 | `daily/YYYY-MM-DD.md`, `incidents.json` and review proposals |
| Issues | 08:00 | Per-Issue evidence, drafts, verified patches and outstanding work |
| PRs | 09:20 | Review memory and evidence, respecting Draft and dependency gates |

One local timer checks for due work. Each lane can claim one turn per Shanghai
day. Grouping related signals, comparing solutions, delivering authorized work
and revisiting decisions all happen in these turns. The [lane contract](../skills/limo-loop/scripts/contract.md)
defines the private receipt. The Issue lane can use the completed retrospective.
The PR lane can also use completed Issue findings. If a peer is still running,
scan independently and reconcile conflicts. The next retrospective checks all
three outcomes. No handoff grants write access or waives a check.

Cloning the project creates no jobs. Keep private state outside Git and use
the [scheduler checks](../skills/limo-loop/SKILL.md#read-only-checks) to
reconcile a missing result. Recover unfinished work from the last successful
cursor and backfill completed days. Never replay a claimed turn or start a
second writer. The repository skill defaults to local Issue patches and a
read-only retrospective. Any additional delivery authority must come from the
operator's explicit, trusted task scope.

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

The project job and three case jobs run in parallel on separate runners.
Each has 25 minutes and records the event commit, tree and parents before
installing dependencies. **PR quality checks** runs even after a failure.
It requires all four jobs to succeed, all four commit IDs to match
`GITHUB_SHA` and all four tree IDs to match. A missing output fails the check.
Inspect the individual job logs for the candidate revision and failing suite.

| Browser job | Suites in execution order |
| --- | --- |
| Case workflows (1/3) | linear, stack-ai, chatgpt, perplexity, v0, codex, multica, orca, langfuse |
| Case workflows (2/3) | opencode, cursor, n8n, dify, openrouter, supabase, sentry, posthog, tide |
| Case workflows (3/3) | airtable, notion, slack, calendly, figma, gamma, elevenlabs, granola, raycast |

Each case shard checks its configured Playwright ports against that runner's
Linux ephemeral range and probes loopback availability before running suites.
Keep the port preflight and `node --test tests/ci-ports.test.mjs` in CI. The
probe closes its sockets; another process can still bind before a server starts,
so a later EADDRINUSE remains a real failure. Do not kill an unknown process or
claim a port's owner without evidence. Configurations that use a port variable
to attach to an existing server must keep that behavior: CI uses their default.

When adding a case, include it in exactly one `CASE_DIRS` list and register
its coverage command. Run `ruby tests/ci.rb` from the repository root with
Ruby's standard library, Bash, Git and Node. This checks the workflow against
the case configs, simulates failed suites and exercises the actual gate with
missing, skipped, cancelled and mismatched results. It records the npm
commands without starting browsers. Run the suites below for product coverage.

Until this harness lands, run its helper tests in the pinned trusted snapshot
and use the target project's existing checks on the target tree. Do not copy
Draft code into other candidates or block an older base on a missing new script.
Once the checks land, removing a gate is a change requiring explicit review.

1. Run `npm ci --ignore-scripts`, `npm run test:maintenance` and
   `npm run coverage -- --maxWorkers=2`. Library statements, branches, functions
   and lines each require 80%. The maintenance suite enforces 80% for lines,
   branches and functions separately from the library.
   Run `npm run coverage -- --config site/cases/<folder>/vitest.config.ts --maxWorkers=2`
   for each of the 24 cases including `tide` in the table.
   Each suite enforces the same four 80% thresholds independently. The root
   suite runs `tests/linear-case.test.tsx` and imports the Stack AI and ChatGPT
   locale tests through `tests/case-locale.test.ts`.
2. Run `npm run roadmap` and inspect `git diff --exit-code HEAD -- docs/roadmap.md`
   in a clean candidate. If a change is needed, review and commit the corrected
   file before repeating the check.
3. Install Chromium with `./node_modules/.bin/playwright install chromium`.
   Use `LIMO_TEST_LIVE=0 LIMO_TEST_PORT=<free-port> npm run e2e -- --workers=2`.
   Playwright starts a production preview after typechecking and building
   the library, site and offline page. The offline tests open isolated HTML copies
   with networking disabled. Run `node --test tests/seo.test.mjs` after the
   build to verify the bilingual guide pages. Then run
   `npm run e2e -- --config site/cases/<folder>/playwright.config.ts --workers=1`
   for every row's cases, one suite at a time per checkout to avoid Vite locks.
   Copy each job's environment from the workflow. Set `MULTICA_INTEGRATED=1`,
   `OPENCODE_INTEGRATED=1`, `DIFY_INTEGRATED=1`, `SENTRY_INTEGRATED=1`,
   `NOTION_INTEGRATED=1`, `FIGMA_INTEGRATED=1` and `GRANOLA_INTEGRATED=1`
   for gallery entry. Leave `PATCHWORK_ISOLATED`, `LUMEN_ISOLATED`,
   `ORCA_LOCALE_ISOLATED`, `*_PREVIEW` and `*_LOCAL_HOST` flags unset.
   Set `PATCHWORK_PORT`, `LUMEN_PORT`, `SWITCHYARD_PORT`, `GROVE_PORT`,
   `ATLAS_PORT`, `RELAYTIME_PORT`, `SONORA_PORT`, `GLINT_PORT` or `TIDE_PORT` only to
   attach to an existing server. Otherwise Codex, Langfuse, n8n, Supabase,
   Airtable, Calendly, ElevenLabs and Raycast start their own servers on
   24572, 24672, 24881, 24961, 24967, 24973, 24979 and 24989 respectively. Tide defaults to 24991.
   For dev entry changes also start a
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

Before cloud work, inspect the selected environment's observed network policy,
repository access, checkout, remote, current main SHA, worktree and existing
branches and PRs. Use the intended client to check required destinations. When
requesting an authorized policy change, retain existing required grants and
verify the scope of each host grant, which may cover all methods and paths.
Verify the change on the intended instance; a published configuration does not
by itself prove that an existing task or a new checkout has the expected tools.

For the locked Playwright version, inspect the installer's planned destinations
with `./node_modules/.bin/playwright install --dry-run chromium`. Provision the
matching browser and system dependencies only through permitted setup. When
using a shared browser cache, use the same `PLAYWRIGHT_BROWSERS_PATH` during
setup and testing; recheck it when Playwright or the lockfile changes.

## Ambiguous writes and network policy

For a timeout or 503 on a push or PR creation, first read the exact branch, PR
head and target. If the intended write is present, treat it as completed; do
not repeat it. If it is absent and the error is clearly transient, retry at most
2 times with increasing delays and perform the same read-back after each
uncertain result. Respect `Retry-After` when supplied; a proxy size-limit error
requires fixing the cause rather than retries. If state changed, is ambiguous,
or differs from the intended object, stop for review. Never repeat a commit or
create another PR to guess at
an unknown outcome. A 403 or explicit policy denial is not transient: stop,
report the domain and operation, and request an authorized configuration
change rather than working around the policy. Never print credentials.

Use the Playwright version in the lockfile and its matching installed browser
for CI-equivalent E2E, including offline runs. A locally available different
browser can provide diagnostic evidence, labelled with its version and limits;
it cannot stand in for the pinned run. Record what was not exercised.
After a merge, check the exact Pages verification, build and deploy run for the
main SHA, then separately verify the public user journey. A green PR gate or
merged status does not establish public deployment or search indexing.
