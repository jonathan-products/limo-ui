# Lumen · agent observability

This independent, Langfuse-inspired workspace follows public concepts from the
[observability guide](https://langfuse.com/docs/observability/overview) and
[project overview](https://github.com/langfuse/langfuse). Wayfinder, its travel
requests, tools, models, usage and prices are fictional. This simulation reads
only the included fixtures. Evaluations live in React state for this visit.

## Investigate a slow response

1. Sort **Latency** or **Cost** descending, or select the highest bar under
   **Metrics**. All three totals and the chart use only the filtered rows.
   P95 uses nearest rank. The graph uses wall time, including overlapping tools.
2. Select `tr_8e4c`. **Inspect error** locates a 5,000 ms ferry lookup inside
   the parallel calls. Inspect the tool's JSON and retryable timeout, then
   select **Highest cost** to find the separate model charge. Input and output
   text are excerpts. The reported usage is part of the simulation.
3. **Compare** defaults to the matching request `tr_71bf`. Read the two
   answers and the current minus baseline deltas. Other runs can be selected
   manually. The comparison aligns calls by role in the workflow and names
   both tools when they differ. Opening a baseline outside the filters clears
   those filters to reveal it.
4. **Evaluate** saves or revises a Good or Poor score with an optional note.
   Filter by **Evaluated** or search for `Unrated`. If a score removes the
   run from a result set, the search field regains focus and a status message
   identifies the saved evaluation.

Fictional USD charges per million input and output tokens are 2 and 8 for
`drift-mini`, 4 and 16 for `atlas-core`, and 9 and 36 for `atlas-pro`.
Only model calls incur costs. Totals are summed in integer microdollars.

## Interaction checks

| Trigger                                                     | Stable anchor and result                                                                                                            |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Arrow keys in a grid cell, then Space or Enter              | Move between visible columns and open the focused row. On phones use Traces to return to the active row.                            |
| Select a flame bar, tree item or compact observation picker | Keep the graph scale fixed. Update the active observation and resize the evidence pane. View spans exposes exact values in a table. |
| Timeline                                                    | Search nested rows, move with arrows and press Enter to inspect. Escape dismisses the dialog and returns to the trigger.            |
| Filters                                                     | Edit a draft, cancel with Escape or apply all nonempty rules. Clear and Reset filters return focus to search.                       |
| Reduced motion                                              | Changes and keyboard feedback remain immediate. Limo controls and AdaptiveHeight respect the system setting.                        |

## Local checks and integration

The entry exports `LangfuseCase`. The runtime sources for the case viewer are
`LangfuseCase.tsx`, `Inspector.tsx`, `Compare.tsx`, `model.ts`, `langfuse.css`
and `inspector.css`. All controls come from the installed Limo UI package.
No network credentials, data export, hosted models or new public APIs are needed.

```sh
npm run coverage -- --config site/cases/langfuse/vitest.config.ts
LUMEN_ISOLATED=1 npm run e2e -- --config site/cases/langfuse/playwright.config.ts
```

Run `npm run dev` and visit `/site/cases/langfuse/preview.html` for the isolated
preview. Once the shared registry includes `langfuse`, omit `LUMEN_ISOLATED`
to run the same tests via the Cases gallery. Set `LUMEN_PORT` to reuse a
running local server.
