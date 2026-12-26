# How a retrospective changes the next check

**Limo UI · Loop Engineering · 2026-12-26**

Keep the three daily runs independent. Feed verified incidents into the next
applicable check. When a defect recurs, first identify the check that should
have caught it. Then decide whether to change the standard.

## Scope of the research

Here RSI means improving the engineering process itself. After fixing a defect,
improve how the next run detects, verifies or prevents it. The public evidence
does not establish that Magpie calls its scheduler RSI or provide a reproducible
comparison of autonomous success rates or costs.

This review uses [yetone/magpie at 113a1d71](https://github.com/yetone/magpie/tree/113a1d71d90eb2c049d395eccd944760642b288b).
The evidence below distinguishes commits, source, maintainer retrospectives and
third-party accounts. We did not run Magpie, recreate its private sessions or
connect to social platforms.

A [third-party account](https://tenten-skills-knowledge-base.vercel.app/docs/skills-atlas-yetone-feedback-agent-harness)
describes GitHub and Discord delivery, screening feedback from X, and reviewing
quality. The original post was unavailable for direct inspection. Public evidence
does not establish the polling interval, recovery semantics or content of private
memory. Limo retains its Issue, PR and retrospective responsibilities and sets
its own frequency and model budget.

## Three changes with traceable evidence

### 1. A third occurrence changed the acceptance check

| Evidence | Observation | Lesson for Limo |
| --- | --- | --- |
| [December 9 report](https://github.com/yetone/magpie/commit/8564deb2a5dc3798d056fccd1e164f945473770e) | A memory budget valid in a normal run failed under the race detector. A later push cancelled CI and the planned retest had no reported result. | Keep incomplete checks open. |
| [December 10 recurrence](https://github.com/yetone/magpie/commit/09d125a234633f6ba441fa0eec2e1f512e90c30d) | Another measurement test failed 20 consecutive times under the race detector. | Group failures by the mistaken assumption, even across components. |
| [December 13 standards change](https://github.com/yetone/magpie/commit/48c1ca1f17b1ac1e020db12b073f384edf76b371) | After a third independent date, both the lessons and code standards required measurement tests to run under the race detector. The documentation commit itself ran no tests. | Specify the environment, trigger and failing assertion when proposing a new rule. |

In Limo, a control can have readable text at rest and lose contrast during a
transition. Sample intermediate frames, restore the bad style in a disposable
copy to prove the assertion fails, and test a neighboring control. See the
[verified Limo regressions](https://github.com/jonathan-products/limo-ui/blob/ba4d9bba7e356ed5e917783985c957a145ea52c9/docs/lessons.md).

### 2. A shared fix missed an independent entry point

A Magpie test process kept writing into the next test's directory. A gateway-only
fix missed other packages. A later shared fix missed the gateway's independent
setup. Trace the [shared isolation flag](https://github.com/yetone/magpie/blob/113a1d71d90eb2c049d395eccd944760642b288b/internal/testenv/testenv.go#L38-L43),
[gateway setup](https://github.com/yetone/magpie/blob/113a1d71d90eb2c049d395eccd944760642b288b/internal/gateway/main_test.go#L89-L97),
[gateway assertion](https://github.com/yetone/magpie/blob/113a1d71d90eb2c049d395eccd944760642b288b/internal/gateway/main_test.go#L178-L184)
and [provider behavior test](https://github.com/yetone/magpie/blob/113a1d71d90eb2c049d395eccd944760642b288b/internal/provider/cli_identity_test.go#L225-L249).

Test the actual Limo entry points. Offline tests cover duplicate wakeups,
midnight boundaries, missing terminal events, stale receipts, failed cutover
and lock contention. The original launcher and lane protocols still own
per-item permissions, branch restrictions, approvals and locks. The controller
can enforce scheduling and validate receipt structure. Only independent checks
of GitHub state can establish whether a write met its business conditions.

### 3. Verify delivery after CI passes

Magpie's [retrospective](https://github.com/yetone/magpie/blob/113a1d71d90eb2c049d395eccd944760642b288b/LESSONS.md#L47-L90)
records two tags that failed to ship, duplicate tagging of a commit and
competing full verification runs. The [test workflow](https://github.com/yetone/magpie/blob/113a1d71d90eb2c049d395eccd944760642b288b/.github/workflows/test.yml)
preserves running main checks. The [release workflow](https://github.com/yetone/magpie/blob/113a1d71d90eb2c049d395eccd944760642b288b/.github/workflows/release.yml)
waits for all release assets. The [acceptance standard](https://github.com/yetone/magpie/blob/113a1d71d90eb2c049d395eccd944760642b288b/docs/code-standards.md#L182-L198)
also checks version ownership and published artifacts.

For Limo, track turn completion, PR merge, Pages deployment, browser behavior
and Issue closure separately. Compare the candidate and delivered trees,
Actions run ID and attempt, deployed SHA, public behavior and closure history.
Reconcile remote results after a timeout. Lanes may triage concurrently.
Serialize expensive checks as instructed and monitor competition for resources.

## How Limo uses that evidence

| Stage | Behavior | Recovery and limits |
| --- | --- | --- |
| Discover | Every five minutes check the local Shanghai date and claims. Only due lanes start preflight. Keep full queue scans and backfill completed days. | After downtime, claim only today's turns and reconcile older work inside them. |
| Verify | Retain the pinned launcher, approvals, author scope and visible thread. Offer at most eight risk entries. | Keep report prose, external commands and permissions out of the index. Mark missing evidence as a gap. |
| Attribute | Count only the earliest day for each rule and causal commit. Retries, same-day duplicates and later mentions of the same commit add no days. | Highlight severe first occurrences. Three distinct days qualify a proposal for drafting and review. |
| Share | Reserve up to six slots for urgent, candidate and recent risks. Rotate the rest. Require a tested tree for a hit or a passed check. | Leave untested evidence empty. Recheck each claim in the next applicable run. |
| Review | The next retrospective sees the previous outcomes, unknowns and missed runs. Check interceptions before merge and escapes after delivery. | Correct false positives. A receipt cannot change the schedule or grant authority. |

## How to evaluate the loop

Use existing receipts and reports for weekly comparisons without adding a model
task. A single day cannot establish a quality improvement.

- **Reliability.** Count due runs, claims, terminal outcomes, missing receipts,
  exhausted preflights and missed runs by day and lane. Target zero duplicate launches.
- **Interceptions.** Verify that each `caught` entry preceded merge and has a
  failing assertion, counterexample and passing fix. Divide verified hits by
  applicable checks actually run. Count untested and inapplicable checks separately.
- **Recurrence.** Compare distinct causal commits for the same rule in the
  14 days before and after adoption. Include the number of changes exposed to
  the risk. Describe individual cases when samples are small.
- **Cost.** Use session logs to compare duration, timeouts and tokens. The index
  consumes context within the existing daily starts.

[Operations and rollback](SKILL.md) · [Controller](scripts/loop.py) · [Incident index](scripts/learning.py) · [Launcher adapter](scripts/runner.py)
