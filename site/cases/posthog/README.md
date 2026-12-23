# Inlet · PostHog-inspired product analytics

A fictional podcast studio investigates where new creators stop before publishing and whether they come back to edit. All records are generated locally. No account, network, analytics SDK, browser storage, production data, or model is required by the case. User-named views live until the case unmounts. The surrounding site owns theme and language.

The [product overview](https://posthog.com/product-analytics), [ordered funnels](https://posthog.com/docs/product-analytics/funnels), [retention](https://posthog.com/docs/product-analytics/retention), and [cohort documentation](https://posthog.com/docs/data/cohorts) informed the workflows. Inlet has original visuals, events, filters and sample results. It implements a focused subset of those concepts.

## Integration handoff

Use the existing Cases shell and its locale provider. Add the project to the data group, remove its roadmap entry, and supply gallery illustrations at integration. No public API changes are needed.

```ts
const project = {
  id: "posthog",
  group: "data",
  name: "PostHog",
  category: "Product analytics",
  categoryZh: "产品分析",
  summary: "Find where podcast creators drop off, then compare activation and retention by cohort.",
  summaryZh: "定位播客创作者的流失环节，对比分群转化与留存。",
}
const implementation = {
  loadView: async () => (await import("./posthog/PostHogCase")).PostHogCase,
  files: files("posthog", "PostHogCase.tsx"),
  components: [
    "DateRangeComparison",
    "FunnelChart",
    "RetentionCohortTable",
    "Segmented",
    "Select",
    "SearchField",
    "Input",
    "Button",
    "Dialog",
    "Drawer",
  ],
}
```

Include these explicit paths in the existing raw source glob. `AdaptiveHeight` also controls mobile filter and detail transitions. The rate chart uses local buttons to display two periods with a shared scale. The volume view uses Limo's `FunnelChart`.

```text
./posthog/{PostHogCase,Funnel,Retention,People,Views,Filters}.tsx
./posthog/{engine,insights,copy}.ts
./posthog/{inlet,funnel,retention}.css
```

## Reproduce the analysis

1. Open Cases → PostHog → Activation. May 4–31, 2026 has 1,047 signups, 826 show creations, 587 audio uploads and 442 publishers. Select Biggest loss to see the 239 creators who made a show and missed upload. Search by synthetic ID, then press Escape to return to the opener.
2. Set the window to one day. Now 32 creators published in time. The drawer distinguishes events after the deadline. Select Device → Mobile and Plan → Studio for an empty segment. Reset filters to recover.
3. Compare against Mobile creators or set a different date range with previous period, previous year or no comparison. Save a view with the selected stage, chart, grouping and comparison. A pinned query remains a snapshot even after its source view is deleted. Reusing the name creates a new identity. Invalid names keep the dialog open.
4. Open Retention. Week 1 counts 376 of 781 eligible creators. Select a cohort cell for its numerator, denominator and linked rosters. Week 4 is incomplete for the default dates. Switch language and reopen the saved view to check state preservation.

## Counting rules

- Dates are inclusive UTC signup days from April through May 2026. Prior periods have equal length. Generated signups start January 30, 2026 with matching April–May 2025 dates for year comparisons. Observations end after June 7, 2026 UTC.
- Count unique creators reaching the four events in order within 24, 72 or 168 elapsed hours of signup, including the deadline. Repeated uploads and unrelated events do not advance a step. The median uses time since signup for creators who reached that step.
- Overall uses signup as the denominator. Step by step uses the previous step. Deltas compare unrounded rates in percentage points. A breakdown varies that dimension across sibling values while keeping the other filters fixed.
- Retention is independent of the conversion window. Group signup days in seven-day blocks from the selected start and count an edit on days 7–13, 14–20, 21–27 or 28–34 after each signup date. A cohort enters a week's denominator only once the last signup day has the full observation period. An incomplete week shows a dash. Aggregate rates weight eligible creators equally.

## Visual and interaction review

| First pass                                                       | Revised behavior                                                                                |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| At 320 px the plan field shrank to 34 px.                        | The filter trigger reveals a two-column panel. Applied facets stay visible when collapsed.      |
| Locating the largest drop required checking each step.           | Biggest loss recalculates with the window and opens that exact roster.                          |
| Saved comparisons used an icon. A reused name could look pinned. | The labeled action pins by identity. Deletion moves focus to an adjacent view or active report. |
| The event list did not explain late publication.                 | Activation details show the UTC deadline and flag late events.                                  |

The selected column, controls and chart scale anchor rate changes. New input can reverse a transition. Reduced motion jumps to the updated layout. Keyboard, hover and touch expose the same underlying counts. Escape cancels a calendar draft or closes the topmost overlay. The case scrolls inside the existing workspace.

## Scoped checks

Run from the repository root. Browser checks use the real Cases listing, so they require the above integration. During isolated review an in-memory Vite transform provided just the registration and gallery placeholders. For an already mounted local server set `INLET_LOCAL_HOST=1` and optionally `INLET_PORT` (default 57687).

```sh
npm run typecheck
npm run coverage -- --config site/cases/posthog/vitest.config.ts --maxWorkers=1
npm run e2e -- --config=site/cases/posthog/playwright.config.ts --workers=1
```

The browser suite exercises the site language switch, Source panel, light and dark themes, mobile touch emulation, long names, date selection in two time zones, reduced motion, forced colors, keyboard recovery and scoped accessibility checks. Physical devices, production registration and the full repository suite remain separate integration checks.
