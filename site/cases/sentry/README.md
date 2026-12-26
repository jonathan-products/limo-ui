# Faultline · Sentry-inspired error monitoring

An independent case for a fictional ticketing app. The interface and test data are original. No SDKs, external accounts, telemetry uploads, persistent records or model requests. The Production label identifies the simulated source environment. Reload to reset.

Reference material includes the official [issue details and interface](https://docs.sentry.io/product/issues/issue-details/), [grouping](https://docs.sentry.io/product/issues/grouping-and-fingerprints/), [breadcrumbs](https://docs.sentry.io/product/issues/issue-details/breadcrumbs/) and [triage](https://docs.sentry.io/product/issues/states-triage/) documentation. Faultline models a small local subset with its own grouping and state rules.

## Reproduce a regression

1. Start on BOX-184. The initial 24-hour window contains 77 events from 37 synthetic users. Inspect the highlighted line in `checkout/hold.ts` and expand its caller. In **Breadcrumbs**, an expired reservation returns HTTP 410 and the next state contains a null hold. Checkout still reads its seat ID. Page to an older event to inspect its own browser, timestamp and trail.
2. Open **Releases**. BOX-184 occurred in 4.7.1, had no samples in 4.7.2 and reappeared in 4.8.0. Choose 4.7.1 and return to **Stack trace**. Its missing map hides the original code. Load the local map to reveal the frame and move focus to it. The map is a bundled fixture switch.
3. Assign **Checkout**, resolve, and simulate a new event on 4.8.0. The same issue regresses, keeping its team. If the previous release filter excluded the event, the filter widens to all releases. Open **Activity** to verify the sequence. Ignore and simulate again to record a silent occurrence. Reopen explicitly.
4. Search for `shareTicket`. BOX-162 has the same exception message but a different function and evidence. Change the time and release filters or select a chart interval. An empty interval has a clear action. **Last hour** with **4.7.1** shows an empty workspace and a filter reset.

## Behavior

- Ignore, Resolve and Reopen hand focus to the new status action immediately. Move to Simulate error in the same frame and press Enter. A resolved issue regresses and focus stays on Simulate error.
- Six distinct groups use the exception type, first file and first function. Samples are deterministic and sorted newest first. A local clock starts on June 18, 2026 at 20:00 UTC. Triage and simulation advance it by one second. Counts include events in the selected window ending at that clock, excluding the lower boundary. Users are distinct visitor IDs. A chart selection narrows event paging, keeping the totals for the wider selection visible.
- The release signal always compares the last seven days across versions. The Releases tab compares the chosen time range across versions. Both use raw occurrence counts. They do not measure rates or establish a deployment cause.
- English and Simplified Chinese share the same state. Diagnostic strings, timestamps, versions, file paths and machine IDs remain intact. The code excerpts are inert text. No real source maps, recurring background jobs or production data.
- In the first pass, a release drill-down could switch to the last issue selected before filtering. The final drill-down retains the visible group. The mobile chart now expands on demand, with a separate interval picker and values table. Check mobile stack visibility and keyboard focus on repair and reopen when updating layout.
- Shared design review handoff — tabs keep their active marker, frame accordions allow immediate reversal, and the chart follows its own height. In reduced motion the same controls, status, values and focus remain available. Escape closes the selector. Issue selection focuses the detail pane.

## Site registration

```ts
{
  id: "sentry",
  group: "engineering",
  name: "Sentry",
  category: "Error monitoring",
  categoryZh: "异常监控",
  summary: "Trace a checkout error, compare releases and reopen a regression.",
  summaryZh: "追踪结算异常，对比发布版本并处理回归。",
}
```

Use the named `SentryCase` export from `./sentry/SentryCase`. Locale defaults to the site's `useLocale()`. Load both case styles via the entry. Expose the following raw sources, starting with `SentryCase.tsx` and omitting the preview, tests, barrel and configurations.

```text
./sentry/{SentryCase,Impact,Investigation}.tsx
./sentry/{telemetry,words,events}.ts
./sentry/{sentry,evidence}.css
```

Catalog references are `LogExplorer`, `ErrorSummary`, `BarChart`, `ActivityTimeline`, `Button`, `EmptyState`, `SearchField`, `Select`, `Accordion`, `Segmented` and `Tabs`. The existing `AdaptiveHeight` helper handles the plot. No package changes are required. The gallery opens `#/cases/sentry`. The events module provides the runtime sample generator and stack frames.

## Run locally

```sh
npm run typecheck
node_modules/.bin/vitest run --config site/cases/sentry/vitest.config.ts --maxWorkers=1 --coverage
CHOKIDAR_USEPOLLING=1 node_modules/.bin/playwright test -c site/cases/sentry/playwright.config.ts --workers=1
```

Independent entry at `/site/cases/sentry/preview.html?lang=zh-CN`. Set `SENTRY_PREVIEW=1` and `SENTRY_PORT` to reuse a running isolated preview. With a registered site, set `SENTRY_INTEGRATED=1` for the same tests through Cases.
