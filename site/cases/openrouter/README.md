# Boreal · OpenRouter-inspired routing lab

Boreal is an independent bilingual Limo UI example. Its six models, providers, prices, timings and 13 seed requests are fictional fixtures. All decisions and charges are simulated in memory. Leaving the case resets the session. No SDK, credentials, network requests, live rates, persistence or actual completions are involved.

The [public catalog](https://openrouter.ai/models) informed the capability filters, model metadata and price comparison. [Routing preferences](https://openrouter.ai/docs/guides/routing/provider-selection), [model fallback](https://openrouter.ai/docs/guides/routing/model-fallbacks) and [usage accounting](https://openrouter.ai/docs/cookbook/administration/usage-accounting) informed the review workflow. The example pairs one fictional endpoint with each model. It omits load balancing across providers for the same model, streaming, discounts and provider-specific billing.

## Site registration

Use the existing site locale provider. The optional locale prop defaults to useLocale().locale. Language and theme changes preserve the in-memory session, including pending work. Open `#/cases/openrouter` from Cases. Activity keeps its search and status when you return from Route lab. View record clears only filters that hide the receipt. Edit route focuses Routing order. Removing a model moves focus to the adjacent removal control or Restore sample route.

```ts
// projects.ts
{
  id: "openrouter",
  group: "workflow",
  name: "OpenRouter",
  category: "Model routing",
  summary: "Compare model costs, test fallback routes and review billed usage.",
  categoryZh: "模型路由",
  summaryZh: "比较模型费用，测试备用路由并核对使用账单。",
}

// registry.ts, explicit source globs
"./openrouter/{OpenRouterCase,Catalog,RoutePanel,Activity}.tsx",
"./openrouter/{engine,control,copy,activityCopy}.ts",
"./openrouter/{boreal,activity}.css",

// registry.ts, implementation
openrouter: {
  loadView: async () => (await import("./openrouter/OpenRouterCase")).OpenRouterCase,
  files: files("openrouter", "OpenRouterCase.tsx"),
  components: [
    "ModelTraffic", "UsageBudget", "CostBreakdown", "Segmented", "Switch",
    "Select", "SearchField", "Input", "Button", "Dialog",
  ],
},
```

The lab also uses AdaptiveHeight for content transitions. No new public component, CSS import, package dependency or shared translation key is needed. After registration open Cases → OpenRouter at `/?lang=en#/cases/openrouter` or `/?lang=zh-CN#/cases/openrouter`. Source should list ten implementation files, starting with OpenRouterCase.tsx. Component references should open in new tabs.

## Decisions to verify

1. With the support digest, inspect Swift Mini to see input and output costs. The catalog sort and search change only the display. Capability filters are requirements for the request. A model stays in the routing order even when hidden by a filter. Try Vision plus Reasoning to empty the catalog and clear the filters to recover.
2. Run the initial route. Slate 3.1 returns a simulated 429. Swift Mini responds for $0.003. Request #014 stores both decisions and the new cumulative spend is $0.16248. Turning off fallback limits evaluation to the first ranked model. Reordering a cost- or latency-sorted model switches to manual priority.
3. On a fresh session set the limit to $0.16. Starting spend is $0.15948. Every default candidate exceeds the remaining $0.00052. Inspect the blocked record, raise the limit to $0.50 and retry. The new record uses normal service and the current limit. The original record and price evidence stay unchanged.
4. Select the all-offline scenario and stop after the first 503. The stopped record retains only completed attempts and costs zero. Search Activity for 503. Restore the request to edit it or retry with faults cleared. Narrow screens split the catalog and route into two views. View record focuses the selected detail, with a return action to the list.

Costs use integer nanodollars. The estimate assumes the exact input and output counts supplied. The simulation checks capabilities, combined context size and remaining budget before dispatch. Skips and failures do not incur charges. Fallback denotes success after one or more prior candidates, including skips. Model traffic counts actual simulated calls only. Ledger aggregates follow the filtered rows. The workspace budget always covers all records. Step pacing is independent of fixture latency.

## Local verification

Run from the repository root. Browser tests use the Cases directory and require the registrations above in the served build. For a running local integration preview, set BOREAL_LOCAL_HOST=1 and BOREAL_PORT to its port. Otherwise the scoped Playwright config starts its own server on port 57667.

```sh
npm run typecheck
npm run coverage -- --config site/cases/openrouter/vitest.config.ts --maxWorkers=1
npm run e2e -- --config site/cases/openrouter/playwright.config.ts --workers=1
```

For the shared design review, keep the catalog heading and route header anchored while filters and route decisions change height. Reverse a filter before the transition ends. Under reduced motion, expose the final rows and checked state immediately. Stop must remain actionable. Do not steal focus from a search field when a request completes. Escape from a price dialog or source drawer returns to its trigger.
