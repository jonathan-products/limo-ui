# Pagefold · Dify-inspired knowledge retrieval

Pagefold is a standalone case for a fictional support team. It uses Limo controls and the site's locale provider. It requires no credentials, network service or persisted storage. Use invented text only. Refreshing resets the index.

The public Dify references for the workflow are [chunking and cleaning](https://docs.dify.ai/en/cloud/use-dify/knowledge/create-knowledge/chunking-and-cleaning-text), [indexing and retrieval settings](https://docs.dify.ai/en/cloud/use-dify/knowledge/create-knowledge/setting-indexing-methods) and [retrieval tests](https://docs.dify.ai/en/cloud/use-dify/knowledge/test-retrieval). The interface, fixtures, comparison and local ranker are original. This case has no affiliation with Dify.

## Try it

1. Open **Compare**. The selected hybrid run and an earlier keyword run use the same question. In English, _Order lookup_ goes from 50% to 65% because “present” matches “gift”. Open either score for a breakdown, filtering counts and the passage in its original revision.
2. **Add document** and keep the holiday policy or paste fictional text. Change the split marker, maximum length and overlap. On a phone, switch to **Preview**. Start indexing, cancel, resume by starting again, then use **Test this index** to run the current question. Compare the new results. Editing a document and rebuilding creates a new revision.
3. **Repair failed document** opens a punctuation-only fixture. Load clean text and retry. During a rebuild, return to the retrieval test to query the previous published version. Failed and cancelled jobs retain their drafts.
4. Test `gift galaxy` at 100%. Lower the threshold from the empty state. Editing the question or settings first invalidates this shortcut. Use history to restore a previous run. Ctrl/⌘ + Enter submits a query. Escape closes an inspection and restores focus.

## Local behavior and boundaries

- The entry locale sets the corpus and first question. Switching language updates controls and keeps the original text, drafts, job, settings and history. The library accepts both languages for built-in document names.
- Import uses a sample or pasted plain text. Native limits are 64 UTF-16 units for names, 5000 for text and 240 for questions. Preview positions count Unicode code points, starting at 1 with inclusive ends. Marker boundaries reset overlap. The preview shows up to 40 chunks. Excess chunks or no searchable terms fail the simulated job. One cancellable timer reports progress and then builds the real in-memory postings.
- The tokenizer folds case, drops selected stop words, recognizes a short bilingual vocabulary, and falls back to individual Han characters. Each distinct query term earns 100 for a direct match, the selected weight for one synonym in hybrid mode, or zero. Divide by the term count, round, apply the inclusive threshold and keep the top K. Ties retain document and passage order. Dashed marks indicate synonyms.
- The last 20 runs retain their own documents and options. Comparison chooses the closest earlier identical trimmed query. It pairs equal passages within each document once, then matches edits at the same starting offset. Rank, score or text changes are flagged. Unpaired entries are added or dropped.
- No file parsing, model inference, vector database, parent-child splitting, reranker or remote write. The scores describe this small dictionary only.

## Integration handoff

```ts
{
  id: "dify",
  group: "workflow",
  name: "Dify",
  category: "Knowledge retrieval",
  categoryZh: "知识库检索",
  summary: "Index support documents, inspect matched chunks and compare the same query.",
  summaryZh: "为客服文档建立索引，核对召回分段，对比同一查询的结果。",
}
```

Load the named `DifyCase` export from `./dify/DifyCase`. Optional `locale` overrides `useLocale()` for isolated consumers. Both stylesheets are imported by the case. Display these sources with `DifyCase.tsx` first, excluding tests, configuration and the standalone preview.

```text
./dify/{DifyCase,Editor,Retrieval,Results}.tsx
./dify/{indexing,words,workspace}.ts
./dify/{dify,responsive}.css
```

Catalog references are `KnowledgeBaseBrowser`, `DocumentIndexingStatus`, `Button`, `Drawer`, `EmptyState`, `Field`, `Input`, `Segmented`, `Slider` and `Textarea`. The existing `AdaptiveHeight` helper handles changing content. No additional package API is required. The integrating owner supplies the case illustration, registry and roadmap changes.

## Verification and motion

```sh
npm run typecheck
node_modules/.bin/vitest run --config site/cases/dify/vitest.config.ts --coverage --maxWorkers=1
CHOKIDAR_USEPOLLING=1 node_modules/.bin/playwright test -c site/cases/dify/playwright.config.ts --workers=1
```

For the independent entry use `/site/cases/dify/preview.html?lang=zh-CN` on a local Vite server. For a registered site set `DIFY_INTEGRATED=1`, `DIFY_PREVIEW=1` and `DIFY_PORT` to the running preview port. The same tests enter through Cases.

Design review handoff for the shared checklist — the results region keeps the query and badges above changing hits. The editor footer stays available on either phone pane. A completed import keeps keyboard focus on the action or the current control. Library and explanation drawers enter from their edges, reverse on Escape and restore focus. Reduced motion uses Limo defaults and preserves the job timer. Recheck the 320px footer and both languages when changing copy.
