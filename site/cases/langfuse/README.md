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
`inspector.css`, `copy.ts`, `compare-copy.ts` and `scenarios.ts`. The controls reuse Limo UI.
This demo runs locally without credentials, data export or hosted models.

```sh
npm run coverage -- --config site/cases/langfuse/vitest.config.ts
npm run e2e -- --config site/cases/langfuse/playwright.config.ts
```

Run `npm run dev` and visit `/site/cases/langfuse/preview.html` for the isolated
preview. Tests enter through the Cases gallery by default and switch language in
the case toolbar. Set `LUMEN_ISOLATED=1` for a preview-only run. Set `LUMEN_PORT` to reuse a
running local server.

On a short screen the comparison header and footer stay visible. Touch or
focus the comparison content and use End or Home to read the full table.
Escape returns focus to Compare. Open baseline goes straight to the selected run.

## Languages

Pass `locale="zh-CN"` to `LangfuseCase` or omit the prop for English. Change
the prop on the mounted case to keep filters, the selected run and span,
the metric, rating and unsaved review text. The site and standalone preview
each pass the case locale to a single `LimoLocaleProvider`. Searches match both languages. Original
prompts, JSON, model names and machine IDs remain verbatim. The preview
includes a language switch and accepts `?lang=zh-CN`.

The switch test verifies the same search, trace ID and saved score in both
languages at 320 px. Both integrated and isolated runs include this check.

### Reusable label overrides

These existing controls accept an optional partial `labels` object.
Omitted keys inherit the component defaults for the current locale where available. `copy.ts` and `compare-copy.ts`
contain full examples. No extra component import is needed.
Set `TraceSpan.keywords` to an optional list of search-only aliases to keep timeline matches stable across languages.

| Control         | Override                                                                                                                                                                         |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RunTrace        | Status names, filter, elapsed time, row and details text. `count(total, visible)` formats empty or filtered sets. `timing(start, duration, parent?)` receives values with units. |
| TraceFlameGraph | `spans(label)`, `timing(label)`, `startedAt(time)`, table headers, disclosure and empty text.                                                                                    |
| FilterBuilder   | Operator names and `rule`, `field`, `operator`, `value`, `remove` formatters with one-based row numbers. The existing `addLabel` controls the add button.                        |
| CodeBlock       | `code` names the code region. `copied` and `error` announce clipboard results. `copyLabel` remains the action text.                                                              |
| ChartProps      | `plot(label)`, `table(label)`, `empty`, `view`, `item`, `value` and `comparison` localize the chart and data table.                                                              |

```tsx
<RunTrace
  title="执行顺序"
  spans={events}
  labels={{ filter: "筛选调用", count: (total, visible) => visible + " / " + total }}
/>
<BarChart label="成本" data={charges} labels={{ view: "查看数值", value: "金额" }} />
```
