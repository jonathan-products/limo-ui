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

The library, site and package checks run in parallel with the case browser
checks on separate runners. Each runner checks out the event SHA and records
the commit, tree and parents before installing dependencies. **PR quality checks**
requires two successful results and matching tree IDs. Inspect both job logs
for the tested revision and individual failures. Each runner has a 25-minute
limit. The case runner starts one Vite server at a time to avoid lock conflicts.

Until this harness lands, run its helper tests in the pinned trusted snapshot
and use the target project's existing checks on the target tree. Do not copy
Draft code into other candidates or block an older base on a missing new script.
Once the checks land, removing a gate is a change requiring explicit review.

1. Run `npm ci --ignore-scripts`, `npm run test:maintenance` and
   `npm run coverage -- --maxWorkers=2`. Library statements, branches, functions
   and lines each require 80%. The maintenance suite enforces 80% for lines,
   branches and functions separately from the library.
   For each of `perplexity`, `v0`, `codex`, `multica`, `orca`, `langfuse`,
   `opencode`, `cursor`, `n8n`, `dify`, `openrouter`, `supabase`, `sentry`, `posthog`, `airtable`, `notion`, `slack` and `calendly`, run
   `npm run coverage -- --config site/cases/<folder>/vitest.config.ts --maxWorkers=2`.
   Each suite enforces the same four 80% thresholds independently. The root
   suite includes the Stack AI and ChatGPT locale tests via `tests/case-locale.test.ts`.
2. Run `npm run roadmap` and inspect `git diff --exit-code HEAD -- docs/roadmap.md`
   in a clean candidate. If a change is needed, review and commit the corrected
   file before repeating the check.
3. Install Chromium with `./node_modules/.bin/playwright install chromium`.
   Use `LIMO_TEST_LIVE=0 LIMO_TEST_PORT=<free-port> npm run e2e -- --workers=2`.
   Playwright starts a production preview after typechecking and building
   the library, site and offline page. The offline tests open isolated HTML copies
   with networking disabled. In addition, run
   `npm run e2e -- --config site/cases/<folder>/playwright.config.ts --workers=1`
   for each of `linear`, `stack-ai`, `chatgpt`, `perplexity`, `v0`, `codex`,
   `multica`, `orca`, `langfuse`, `opencode`, `cursor`, `n8n`, `dify`,
   `openrouter`, `supabase`, `sentry`, `posthog`, `airtable`, `notion`, `slack` and `calendly`. Set `MULTICA_INTEGRATED=1`,
   `OPENCODE_INTEGRATED=1`, `DIFY_INTEGRATED=1`, `SENTRY_INTEGRATED=1` and `NOTION_INTEGRATED=1` for gallery entry.
   Cursor, n8n, OpenRouter, Supabase, PostHog, Airtable, Slack and Calendly already open the site.
   Leave `PATCHWORK_ISOLATED`, `LUMEN_ISOLATED` and `ORCA_LOCALE_ISOLATED`
   unset for integrated locale checks.
   Leave `PATCHWORK_PORT`, `LUMEN_PORT`, `SWITCHYARD_PORT`, `GROVE_PORT`, `ATLAS_PORT` and `RELAYTIME_PORT`
   unset so Codex, Langfuse, n8n, Supabase, Airtable and Calendly start their own servers on
   57572, 57672, 57881, 57961, 57967 and 57973 respectively. Set those ports only when
   targeting existing servers. CI assigns `OPENCODE_PORT=54928`,
   `PARCEL_PORT=54929`, `DIFY_PORT=54930`, `BOREAL_PORT=54931`, `SENTRY_PORT=54932`, `INLET_PORT=54933`,
   `NOTION_PORT=54934` and `CANOPY_PORT=54935`.
   Leave `OPENCODE_PREVIEW`, `PARCEL_LOCAL_HOST`, `DIFY_PREVIEW`,
   `BOREAL_LOCAL_HOST`, `SENTRY_PREVIEW`, `INLET_LOCAL_HOST`, `NOTION_PREVIEW` and
   `CANOPY_LOCAL_HOST` unset so these suites start fresh servers.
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
