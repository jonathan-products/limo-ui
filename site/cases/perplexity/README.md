# Quarry · Perplexity-inspired research workspace

Quarry compares three fictional AI tools for an eight-person design studio. Five invented records in `desk.ts` provide every price, time estimate, vote and policy excerpt. A local keyword search and three timed steps simulate research. The case never retrieves web pages, calls a model, uses credentials or writes to persistent storage. Reloading restores the original examples.

## Integration

Import `{ PerplexityCase }` from `./cases/perplexity`. The view imports `perplexity.css` and fills the host’s available height. The host supplies Geist, `@limo-ui/react/styles.css` and the document theme for portaled controls. The source viewer needs `PerplexityCase.tsx`, `Report.tsx`, `Sources.tsx`, `desk.ts` and `perplexity.css`.

The case reuses ResearchProgress, InlineCitation, SourceList, Segmented, Drawer, Button, Input, Select and Textarea. CitationClaim, AdaptiveHeight and useRowSelection come from the same public entry. There is no new package export.

## Try it

1. Open Cases → Perplexity, or go to `#/cases/perplexity`. Switch between **8 seats** and **Per seat**. Only the displayed monthly cost changes. The underlying records and pilot votes stay fixed.
2. Activate the citation beside Moss, then **Preview source**. Inspect the passage and choose **Back to claim**. At narrow widths, use the book button to open the source drawer. Scroll to the end of the report and try a related question above the composer.
3. Ask “Moss vs Kite, which saves the most time?” Press Enter to submit or Shift+Enter to insert a line break. Stop after the first stage and switch to another thread. Return and resume. A running thread pauses on departure. Drafts, cost basis, steps, evidence selection and reading offset belong to the thread.
4. Ask “Kite price” followed by “How much does it cost?” The pronoun refers to the previously named tool. The limited search recognizes tool names and pilot topics including cost, time, preference, budget and data handling. It does not interpret arbitrary questions.
5. Select **Pilot logs** and ask “Can we use client files?” The policy is outside the collection. **Search all sources** appends another turn and leaves later answers intact. For a topic such as “Ocean currents”, there is no matching evidence. Edit the question or choose a suggestion.

## Interaction review

| Trigger | Anchor | Expected result |
| --- | --- | --- |
| Select a history item | History button and reading position | A single marker follows the selected thread and redirects on reversal. Reduced motion settles immediately. |
| Pause or resume | Research steps and keyboard focus | Completed work stays visible. Completion returns focus from the retiring control to the summary without stealing it from the composer. |
| Inspect an older claim | Question, source number and original button | Preview Nori from the comparison table, change threads, then return. Back to claim reveals and focuses that table citation even if the lead or another answer cites Nori too. |
| Change scope or ask a suggestion | Current draft | Existing answers retain their own evidence. Suggestions and retries preserve unsent text. |
| Resize and zoom | Reading column and bottom input | Navigation and sources move into drawers. The article scrolls independently. Fields and long questions wrap. |

## Verification

Run these commands from the repository root. The browser suite expects the integrated Cases route. Use `QUARRY_PORT` to choose a free local port and `QUARRY_PREVIEW=1` to reuse a running server.

```sh
npm run typecheck
npm run coverage -- --config site/cases/perplexity/vitest.config.ts
npm run e2e -- --config site/cases/perplexity/playwright.config.ts
```
